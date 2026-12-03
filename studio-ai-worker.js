// Loaded only after the learner explicitly starts on-device AI.
import {WebWorkerMLCEngineHandler} from 'https://cdn.jsdelivr.net/npm/@mlc-ai/web-llm@0.2.89/lib/index.js';
const handler=new WebWorkerMLCEngineHandler();
self.onmessage=event=>handler.onmessage(event);
