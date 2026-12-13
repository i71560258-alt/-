import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import multer from 'multer';
import mammoth from 'mammoth';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 20 * 1024 * 1024, // 20MB per file
    files: 3,
  },
});

type RawGeneratedQuestion = {
  prompt?: string;
  options?: string[];
  correctIndex?: number;
  explanation?: string;
  difficulty?: string;
};

type RawGeneratedExam = {
  examTitle?: string;
  description?: string;
  questions?: RawGeneratedQuestion[];
};

const LANGUAGE_INSTRUCTIONS: Record<string, string> = {
  auto: 'Use the exact primary language and script of the uploaded document (for example, if the document is in Uzbek Cyrillic use Uzbek Cyrillic, if Uzbek Latin use Uzbek Latin, if Tajik use Tajik Cyrillic, if Russian use Russian, if English use English).',
  uz_cyrl: 'Write all questions, 4 options, title, description, and explanations strictly in Uzbek (Cyrillic script, Ўзбек тили).',
  uz_latn: "Write all questions, 4 options, title, description, and explanations strictly in Uzbek (Latin script, O'zbek tili).",
  tg: 'Write all questions, 4 options, title, description, and explanations strictly in Tajik (Cyrillic script, Забони тоҷикӣ).',
  ru: 'Write all questions, 4 options, title, description, and explanations strictly in Russian.',
  en: 'Write all questions, 4 options, title, description, and explanations strictly in English.',
};

function decodeFilename(rawName: string): string {
  try {
    const decoded = Buffer.from(rawName, 'latin1').toString('utf8');
    // If decoded string contains replacement character, fallback to rawName
    if (decoded.includes('\uFFFD')) return rawName;
    return decoded;
  } catch {
    return rawName;
  }
}

function sampleDocumentText(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  const sliceCount = 5;
  const sliceSize = Math.floor(maxChars / sliceCount);
  const step = Math.floor((text.length - sliceSize) / (sliceCount - 1));
  const chunks: string[] = [];
  for (let i = 0; i < sliceCount; i += 1) {
    const start = i * step;
    chunks.push(text.slice(start, start + sliceSize));
  }
  return chunks.join('\n\n[...]\n\n');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post(
    '/api/generate-exam-from-file',
    (req, res, next) => {
      upload.array('files', 3)(req, res, (err) => {
        if (err) {
          if (err instanceof multer.MulterError) {
            if (err.code === 'LIMIT_FILE_SIZE') {
              return res.status(400).json({
                error: 'Ҳаҷми файл аз 20 МБ зиёд аст. Лутфан файли хурдтар бор кунед.',
              });
            }
            if (err.code === 'LIMIT_FILE_COUNT') {
              return res.status(400).json({
                error: 'Дар як вақт то 3 файл бор кардан мумкин аст.',
              });
            }
          }
          return res.status(400).json({
            error: err instanceof Error ? err.message : 'Хатои боргузории файл.',
          });
        }
        next();
      });
    },
    async (req, res) => {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({
          error:
            'Калиди GEMINI_API_KEY танзим нашудааст. Лутфан онро дар Settings > Secrets санҷед.',
        });
      }

      const files = (req.files as Express.Multer.File[]) || [];
      if (files.length === 0) {
        return res.status(400).json({
          error: 'Лутфан ҳадди ақал як файли Word (.docx) ё PDF (.pdf) интихоб кунед.',
        });
      }

      // Stream NDJSON immediately so proxies never time out an idle HTTP connection
      res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('X-Accel-Buffering', 'no');
      res.flushHeaders();

      const sendEvent = (payload: Record<string, unknown>) => {
        if (!res.writableEnded) {
          res.write(`${JSON.stringify(payload)}\n`);
        }
      };

      let heartbeatTimer: ReturnType<typeof setInterval> | null = null;

      try {
        sendEvent({
          type: 'progress',
          message: 'Ҳуҷҷатҳо хонда мешаванд...',
        });

        const questionCountRaw = Number(req.body?.questionCount) || 10;
        const questionCount = Math.max(3, Math.min(30, Math.round(questionCountRaw)));
        const difficulty = String(req.body?.difficulty || 'Омехта');
        const language = String(req.body?.language || 'auto');
        const customTitle = String(req.body?.customTitle || '').trim();

        const perFileCharBudget = Math.max(12000, Math.floor(45000 / files.length));

        const parts: Array<
          { text: string } | { inlineData: { mimeType: string; data: string } }
        > = [];
        let hasPdf = false;
        const displayNames: string[] = [];

        for (const file of files) {
          const fileName = decodeFilename(file.originalname);
          displayNames.push(fileName);
          const ext = path.extname(fileName).toLowerCase();
          const mime = (file.mimetype || '').toLowerCase();

          if (ext === '.pdf' || mime === 'application/pdf') {
            hasPdf = true;
            parts.push({
              text: `--- Ҳуҷҷати PDF: ${fileName} ---`,
            });
            parts.push({
              inlineData: {
                mimeType: 'application/pdf',
                data: file.buffer.toString('base64'),
              },
            });
          } else if (
            ext === '.docx' ||
            mime ===
              'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
          ) {
            let text = '';
            try {
              const extracted = await mammoth.extractRawText({ buffer: file.buffer });
              text = (extracted.value || '').trim();
            } catch {
              sendEvent({
                type: 'error',
                error: `Файли «${fileName}»-ро хонда нашуд. Боварӣ ҳосил кунед, ки он файли дурусти .docx мебошад (на .doc бо номи тағйирёфта).`,
              });
              return res.end();
            }

            if (!text) {
              sendEvent({
                type: 'error',
                error: `Аз файли «${fileName}» матн ёфт нашуд. Эҳтимол файл холӣ ё танҳо аз расм иборат аст.`,
              });
              return res.end();
            }

            const sampled = sampleDocumentText(text, perFileCharBudget);
            parts.push({
              text: `--- Ҳуҷҷати Word (${fileName}) ---\n${sampled}`,
            });
          } else if (ext === '.doc' || mime === 'application/msword') {
            sendEvent({
              type: 'error',
              error: `Формати кӯҳнаи .doc («${fileName}») дастгирӣ намешавад. Лутфан онро дар Word ҳамчун .docx ё .pdf захира кунед.`,
            });
            return res.end();
          } else if (ext === '.txt' || ext === '.md' || mime.startsWith('text/')) {
            const text = file.buffer.toString('utf8').trim();
            if (!text) {
              sendEvent({
                type: 'error',
                error: `Файли «${fileName}» холӣ аст.`,
              });
              return res.end();
            }
            const sampled = sampleDocumentText(text, perFileCharBudget);
            parts.push({
              text: `--- Файли матнӣ (${fileName}) ---\n${sampled}`,
            });
          } else {
            sendEvent({
              type: 'error',
              error: `Формати «${fileName}» дастгирӣ намешавад. Танҳо .pdf, .docx ва .txt қабул мешаванд.`,
            });
            return res.end();
          }
        }

        const languageDirective =
          LANGUAGE_INSTRUCTIONS[language] || LANGUAGE_INSTRUCTIONS.auto;

        const difficultyDirective =
          difficulty === 'Омехта'
            ? 'Vary question difficulties across easy, medium, and hard.'
            : `Target "${difficulty}" difficulty level for the questions.`;

        const promptText = [
          `You are an expert academic exam author.`,
          `Carefully analyze the provided Word/PDF document content and create exactly ${questionCount} high-quality multiple-choice exam questions to test the student's real comprehension of the material.`,
          `CRITICAL RULES:`,
          `1. Every single question MUST have strictly 4 plausible, distinct answer options.`,
          `2. Provide the exact 0-based index (0, 1, 2, or 3) of the single correct option in "correctIndex". Vary the position of the correct answer across questions so it is not always index 0.`,
          `3. Include a concise, accurate explanation ("explanation") grounded directly in the uploaded document.`,
          `4. For each question's "difficulty" field, use strictly one of: "Осон", "Миёна", or "Душвор".`,
          `5. ${difficultyDirective}`,
          `6. ${languageDirective}`,
          customTitle
            ? `7. Use "${customTitle}" as the examTitle (or refine it slightly if needed).`
            : `7. Create a clear, concise "examTitle" and 1-sentence "description" summarizing the uploaded document's subject.`,
        ].join('\n');

        parts.unshift({ text: promptText });

        sendEvent({
          type: 'progress',
          message: `Таҳлили матн ва сохтани ${questionCount} савол...`,
        });

        const startedAt = Date.now();
        heartbeatTimer = setInterval(() => {
          const elapsed = Math.round((Date.now() - startedAt) / 1000);
          sendEvent({ type: 'heartbeat', elapsed });
        }, 2000);

        const ai = new GoogleGenAI({
          apiKey,
          httpOptions: {
            headers: {
              'User-Agent': 'aistudio-build',
            },
          },
        });

        // Use fast gemini-3.5-flash-lite for text/docx, and gemini-4-hydrogen for PDF multimodal
        const modelName = hasPdf ? 'gemini-4-hydrogen' : 'gemini-3.5-flash-lite';

        let parsed: RawGeneratedExam | null = null;
        let lastGenErr: unknown = null;

        for (let attemptIdx = 0; attemptIdx < 2; attemptIdx += 1) {
          try {
            const response = await ai.models.generateContent({
              model: modelName,
              contents: { parts },
              config: {
                responseMimeType: 'application/json',
                responseSchema: {
                  type: Type.OBJECT,
                  properties: {
                    examTitle: {
                      type: Type.STRING,
                      description: 'Clear exam subject title.',
                    },
                    description: {
                      type: Type.STRING,
                      description: 'Short 1-2 sentence summary of the test.',
                    },
                    questions: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          prompt: {
                            type: Type.STRING,
                            description: 'The exam question text.',
                          },
                          options: {
                            type: Type.ARRAY,
                            items: { type: Type.STRING },
                            description: 'Strictly 4 answer choices.',
                          },
                          correctIndex: {
                            type: Type.INTEGER,
                            description: '0-based index (0..3) of the correct option.',
                          },
                          explanation: {
                            type: Type.STRING,
                            description: 'Short explanation referencing the document.',
                          },
                          difficulty: {
                            type: Type.STRING,
                            description: 'One of: Осон, Миёна, Душвор',
                          },
                        },
                        required: [
                          'prompt',
                          'options',
                          'correctIndex',
                          'explanation',
                          'difficulty',
                        ],
                      },
                    },
                  },
                  required: ['examTitle', 'description', 'questions'],
                },
              },
            });

            const rawText = (response.text ?? '').trim();
            if (!rawText) {
              throw new Error('Empty response from model');
            }
            parsed = JSON.parse(rawText) as RawGeneratedExam;
            if (Array.isArray(parsed.questions) && parsed.questions.length > 0) {
              break;
            }
          } catch (err) {
            lastGenErr = err;
            if (attemptIdx === 0) {
              sendEvent({
                type: 'progress',
                message: 'Такмили саволҳо...',
              });
            }
          }
        }

        if (heartbeatTimer) {
          clearInterval(heartbeatTimer);
          heartbeatTimer = null;
        }

        if (!parsed) {
          if (lastGenErr) throw lastGenErr;
          sendEvent({
            type: 'error',
            error: 'Аз хидмати зеҳнӣ ҷавоб гирифта нашуд. Лутфан бори дигар кӯшиш кунед.',
          });
          return res.end();
        }

        const rawQuestions = Array.isArray(parsed.questions)
          ? parsed.questions
          : [];

        if (rawQuestions.length === 0) {
          sendEvent({
            type: 'error',
            error:
              'Аз ин ҳуҷҷат саволҳои тестӣ тартиб додан муяссар нашуд. Лутфан ҳуҷҷати дорои матни бештар бор кунед.',
          });
          return res.end();
        }

        const normalizedQuestions = rawQuestions
          .filter((q) => typeof q.prompt === 'string' && q.prompt.trim().length > 0)
          .map((q, idx) => {
            const opts = Array.isArray(q.options)
              ? q.options.map((o) => String(o || '').trim()).filter(Boolean)
              : [];
            while (opts.length < 4) {
              opts.push(`Варианти ${opts.length + 1}`);
            }
            const fourOptions = opts.slice(0, 4);
            const rawIdx = Number(q.correctIndex);
            const correctIndex =
              Number.isInteger(rawIdx) && rawIdx >= 0 && rawIdx < 4 ? rawIdx : 0;

            const diff =
              q.difficulty === 'Осон' ||
              q.difficulty === 'Миёна' ||
              q.difficulty === 'Душвор'
                ? q.difficulty
                : 'Миёна';

            return {
              id: `ai-${Date.now()}-${idx}`,
              prompt: String(q.prompt).trim(),
              options: fourOptions,
              correctIndex,
              explanation:
                String(q.explanation || '').trim() ||
                `Ҷавоби дуруст: ${fourOptions[correctIndex]}`,
              difficulty: diff,
            };
          });

        sendEvent({
          type: 'result',
          data: {
            examTitle:
              customTitle ||
              String(parsed.examTitle || '').trim() ||
              displayNames[0].replace(/\.[^.]+$/, ''),
            description:
              String(parsed.description || '').trim() ||
              `Тест дар асоси ҳуҷҷати «${displayNames[0]}» омода шудааст.`,
            questions: normalizedQuestions,
          },
        });
        return res.end();
      } catch (err: unknown) {
        if (heartbeatTimer) {
          clearInterval(heartbeatTimer);
          heartbeatTimer = null;
        }
        console.error('Error generating exam from file:', err);
        const message =
          err instanceof Error ? err.message : 'Хатои дохилии сервер.';
        let friendlyError = `Ҳангоми таҳлили ҳуҷҷат хатогӣ рух дод: ${message}`;
        if (
          message.includes('API_KEY_INVALID') ||
          message.includes('PERMISSION_DENIED') ||
          message.includes('403')
        ) {
          friendlyError =
            'Дастрасӣ ба Gemini API рад шуд. Лутфан калиди API-ро дар Settings > Secrets санҷед.';
        } else if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
          friendlyError =
            'Лимити дархостҳо пур шуд. Лутфан каме интизор шавед ва дубора кӯшиш кунед.';
        }
        sendEvent({ type: 'error', error: friendlyError });
        return res.end();
      }
    },
  );

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build not found. Run npm run build.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
