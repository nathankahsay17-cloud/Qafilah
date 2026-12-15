import { extractDraft } from './provider.mjs';

const json = (value, status = 200) => Response.json(value, {status, headers: {'Cache-Control': 'no-store'}});
const allowedAudio = new Set(['audio/webm', 'audio/ogg', 'audio/mpeg', 'audio/mp4', 'audio/x-m4a', 'audio/wav', 'audio/x-wav']);

export async function handleAnalyze(request, config = {}, fetcher = fetch) {
  const url = new URL(request.url);
  if (request.method === 'GET') return json({available: !!config.OPENAI_API_KEY?.trim()});
  if (request.method !== 'POST') return json({error: 'Use the Studio to submit an offer.'}, 405);
  if (request.headers.get('Origin') && request.headers.get('Origin') !== url.origin) return json({error: 'Open the Studio on this site.'}, 403);
  if (!config.OPENAI_API_KEY?.trim()) return json({error: 'AI analysis needs an OpenAI API key on the server.'}, 503);

  try {
    const form = await request.formData();
    let transcript = String(form.get('transcript') || '').trim();
    const audio = form.get('audio');
    if (audio && typeof audio.arrayBuffer === 'function') {
      const mime = audio.type.split(';')[0].toLowerCase();
      const type = ({'audio/mp3':'audio/mpeg','audio/m4a':'audio/mp4','audio/x-m4a':'audio/mp4','audio/opus':'audio/ogg','audio/x-wav':'audio/wav'})[mime]||mime;
      if (!allowedAudio.has(type) || !audio.size || audio.size > 12 * 1024 * 1024) return json({error: 'Choose a voice recording under 12 MB (WebM, OGG, MP3, MP4 or WAV).'}, 400);
      const upload = new FormData();
      upload.append('file', audio, 'seller-note.' + ({'audio/webm':'webm','audio/ogg':'ogg','audio/mpeg':'mp3','audio/mp4':'m4a','audio/x-m4a':'m4a','audio/wav':'wav','audio/x-wav':'wav'}[type]));
      upload.append('model', config.OPENAI_TRANSCRIPTION_MODEL || 'gpt-transcribe');
      const response = await fetcher('https://api.openai.com/v1/audio/transcriptions', {method:'POST', headers:{Authorization:'Bearer '+config.OPENAI_API_KEY}, body:upload, signal:AbortSignal.timeout(45000)});
      if (!response.ok) throw Object.assign(Error('Transcription unavailable.'),{status:response.status,voice:true});
      transcript = String((await response.json()).text || '').trim();
    }
    if (!transcript || transcript.length > 1300) return json({error: 'Enter an offer or record a shorter voice note.'}, 400);
    const draft = await extractDraft({transcript, config, fetcher});
    if (!draft.items.length) return json({transcript,error:'No products found. Describe what you are selling and try again.'},422);
    return json({transcript, draft});
  } catch (error) {
    if (error.code==='TOO_MANY') return json({error:'Describe up to eight products at a time.'},422);
    if (error.name==='TimeoutError') return json({error:'AI timed out. Retry or use the local catalogue.'},504);
    if (error.status===429) return json({error:'AI usage limit reached. Check the server account or use the local catalogue.'},429);
    if ([401,403].includes(error.status)) return json({error:'AI access was denied. The server owner should check the key and model access.'},503);
    if (error.voice && error.status===400) return json({error:'Could not transcribe this file. Try another recording or type the offer.'},422);
    return json({error:'AI could not prepare a complete offer. Retry or use the local catalogue.'},502);
  }
}
