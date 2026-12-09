import React, { useState } from 'react';
import { Bot, ImagePlus, Send, X } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { Card, ErrorBanner, ProvenanceBadge } from '../components/ui';

interface ChatMsg {
  role: 'user' | 'assistant';
  content: string;
  imageBase64?: string;
}

const QUICK_PROMPTS = [
  'Best irrigation schedule for Rabi Wheat at CRI stage?',
  'How to correct Nitrogen deficiency in Rice?',
  'Explain PM-KISAN & PMFBY benefits for small farmers.',
];

function renderFormattedText(text: string): React.ReactNode {
  return text.split('\n').map((line, lineIdx) => {
    const tokens = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
    const rendered = tokens.map((tok, i) => {
      if (tok.startsWith('**') && tok.endsWith('**')) {
        return <strong key={i} className="font-semibold">{tok.slice(2, -2)}</strong>;
      }
      if (tok.startsWith('`') && tok.endsWith('`')) {
        return (
          <code key={i} className="rounded bg-black/10 px-1 py-0.5 text-xs font-mono">
            {tok.slice(1, -1)}
          </code>
        );
      }
      return <React.Fragment key={i}>{tok}</React.Fragment>;
    });
    return (
      <p key={lineIdx} className={lineIdx > 0 ? 'mt-1.5' : ''}>
        {rendered}
      </p>
    );
  });
}

export const AgriBotPage: React.FC = () => {
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      role: 'assistant',
      content:
        'Namaste! I am **AgriBot**, your farming assistant powered by Ollama Cloud (`llama3.2` for text & `llama3.2-vision` for leaf/soil photos). Ask me anything about crops, fertilizers, pests, irrigation, or schemes.',
    },
  ]);
  const [input, setInput] = useState('');
  const [attachedImage, setAttachedImage] = useState('');
  const [modelBadge, setModelBadge] = useState('Ollama llama3.2');
  const [isLiveAI, setIsLiveAI] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleImage = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setAttachedImage(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const sendMessage = async (textOverride?: string) => {
    const content = (textOverride ?? input).trim();
    if (!content && !attachedImage) return;

    const userMsg: ChatMsg = {
      role: 'user',
      content: content || 'Please inspect this crop image.',
      ...(attachedImage ? { imageBase64: attachedImage } : {}),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setAttachedImage('');
    setLoading(true);
    setError('');

    try {
      const res = await apiRequest<{
        reply: string;
        modelUsed: string;
        isLiveAI: boolean;
      }>('/agribot/chat', {
        method: 'POST',
        body: JSON.stringify({ messages: nextHistory.slice(-10) }),
      });
      setModelBadge(res.modelUsed);
      setIsLiveAI(res.isLiveAI);
      setMessages([...nextHistory, { role: 'assistant', content: res.reply }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AgriBot request failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">AgriBot AI Assistant</h1>
          <p className="text-sm text-slate-500">
            Conversational agricultural guidance & crop image Q&A via Ollama Cloud.
          </p>
        </div>
        <ProvenanceBadge
          type={isLiveAI ? 'live' : 'fallback'}
          label={modelBadge}
        />
      </div>

      {error && <ErrorBanner message={error} />}

      <div className="flex flex-wrap gap-2">
        {QUICK_PROMPTS.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => sendMessage(q)}
            className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800 hover:bg-emerald-100"
          >
            {q}
          </button>
        ))}
      </div>

      <Card className="flex h-[520px] flex-col p-0 overflow-hidden">
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-emerald-600 text-white'
                    : 'border border-slate-100 bg-slate-50 text-slate-800'
                }`}
              >
                {m.role === 'assistant' && (
                  <div className="mb-1 flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                    <Bot className="h-3.5 w-3.5" /> AgriBot
                  </div>
                )}
                {m.imageBase64 && (
                  <img
                    src={m.imageBase64}
                    alt="Attachment"
                    className="mb-2 max-h-40 rounded-xl object-contain"
                  />
                )}
                <div>{renderFormattedText(m.content)}</div>
              </div>
            </div>
          ))}
          {loading && (
            <div className="text-xs font-medium text-slate-500">AgriBot is thinking...</div>
          )}
        </div>

        <div className="border-t border-slate-100 bg-white p-3">
          {attachedImage && (
            <div className="mb-2 flex items-center gap-2">
              <img src={attachedImage} alt="Preview" className="h-12 w-12 rounded-lg object-cover" />
              <button
                type="button"
                onClick={() => setAttachedImage('')}
                className="rounded-full bg-slate-100 p-1 text-slate-600 hover:bg-rose-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="flex items-center gap-2"
          >
            <label className="cursor-pointer rounded-xl border border-slate-200 p-2.5 text-slate-600 hover:bg-emerald-50">
              <ImagePlus className="h-4 w-4" />
              <input
                type="file"
                accept="image/*"
                onChange={(e) => handleImage(e.target.files?.[0])}
                className="hidden"
              />
            </label>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about crop nutrition, pests, weather, or attach a leaf photo..."
              className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-hidden"
            />
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              <Send className="h-4 w-4" /> Send
            </button>
          </form>
        </div>
      </Card>
    </div>
  );
};
