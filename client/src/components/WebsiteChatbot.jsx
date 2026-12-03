import { Fragment, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { ArrowUp, ConciergeBell, RotateCcw, X } from 'lucide-react';
import { getErrorMessage } from '../api/client.js';
import { publicApi } from '../api/index.js';
import { usePublicHotel } from '../hooks/usePublicSite.js';

const MAX_HISTORY_MESSAGES = 12;
const MAX_MESSAGE_LENGTH = 2000;
const STORE_KEY = 'lsh-concierge-chat';
const SUGGESTIONS = [
  'What rooms do you have and what do they cost?',
  'Do you offer an airport transfer?',
  'How do I book a room?',
  'How can I contact the hotel?',
];

function buildHistory(messages, question) {
  const recent = messages
    .filter((message) => typeof message.text === 'string' && message.text.trim())
    .slice(-(MAX_HISTORY_MESSAGES - 1))
    .map((message) => ({
      role: message.role === 'user' ? 'user' : 'model',
      text: message.text.trim().slice(0, MAX_MESSAGE_LENGTH),
    }));

  const history = [...recent, { role: 'user', text: question }];
  while (history.length > 1 && history[0]?.role !== 'user') history.shift();
  return history;
}

/** **bold** and [label](/path) links — rendered as React nodes, never as HTML. */
function renderInline(text, keyPrefix) {
  const parts = text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\))/g);
  return parts.map((part, index) => {
    const key = `${keyPrefix}-${index}`;
    const bold = part.match(/^\*\*([^*]+)\*\*$/);
    if (bold) return <strong key={key}>{bold[1]}</strong>;
    const link = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
    if (link) {
      const [, label, href] = link;
      if (href.startsWith('/') && !href.startsWith('//')) return <Link key={key} to={href}>{label}</Link>;
      if (/^https?:\/\//.test(href)) return <a key={key} href={href} target="_blank" rel="noopener noreferrer">{label}</a>;
      return <Fragment key={key}>{label}</Fragment>;
    }
    // Bare site paths such as (/rooms) become links too.
    return part.split(/(\/(?:rooms|services|gallery|contact|register|login|faq|pricing)\b)/g).map((piece, i) =>
      /^\/(rooms|services|gallery|contact|register|login|faq|pricing)$/.test(piece)
        ? <Link key={`${key}-${i}`} to={piece}>{piece}</Link>
        : <Fragment key={`${key}-${i}`}>{piece}</Fragment>,
    );
  });
}

/** Paragraphs and bullet lists from the assistant's plain-text reply. */
export function RichText({ text }) {
  const blocks = [];
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    const bullet = line.match(/^(?:[*•-]|\d+[.)])\s+(.*)$/);
    if (bullet) {
      const last = blocks.at(-1);
      if (last?.type === 'list') last.items.push(bullet[1]);
      else blocks.push({ type: 'list', items: [bullet[1]] });
    } else if (line) blocks.push({ type: 'p', text: line });
  }
  return blocks.map((block, index) =>
    block.type === 'list' ? (
      <ul key={index}>
        {block.items.map((item, i) => (
          <li key={i}>{renderInline(item, `${index}-${i}`)}</li>
        ))}
      </ul>
    ) : (
      <p key={index}>{renderInline(block.text, String(index))}</p>
    ),
  );
}

function readStored() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORE_KEY) || '[]');
    return Array.isArray(saved) ? saved.filter((m) => m && typeof m.text === 'string').slice(-30) : [];
  } catch {
    return [];
  }
}

export default function WebsiteChatbot() {
  const { hotel } = usePublicHotel();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [messages, setMessages] = useState(readStored);
  const listRef = useRef(null);
  const inputRef = useRef(null);
  const hotelName = hotel?.name?.trim() || 'Luxury Star Hotel';
  const panelId = 'website-chat-panel';
  const titleId = 'website-chat-title';

  const send = useMutation({
    mutationFn: (history) => publicApi.chat({ hotel: hotel?._id, messages: history }),
    onSuccess: (result) => setMessages((current) => [...current, { role: 'model', text: result.reply, at: Date.now() }]),
    onError: (error) =>
      setMessages((current) => [
        ...current,
        {
          role: 'model',
          error: true,
          at: Date.now(),
          text: getErrorMessage(error, 'Our concierge is unavailable right now. Please use the contact page (/contact).'),
        },
      ]),
  });

  useEffect(() => {
    try {
      sessionStorage.setItem(STORE_KEY, JSON.stringify(messages.slice(-30)));
    } catch {
      /* storage unavailable */
    }
  }, [messages]);

  useEffect(() => {
    if (open) listRef.current?.scrollTo?.({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [open, messages, send.isPending]);

  useEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    input.style.height = 'auto';
    input.style.height = `${Math.min(input.scrollHeight, 120)}px`;
  }, [draft]);

  function ask(text) {
    const question = text.trim().slice(0, MAX_MESSAGE_LENGTH);
    if (!question || send.isPending) return;
    const history = buildHistory(messages, question);
    setMessages((current) => [...current, { role: 'user', text: question, at: Date.now() }]);
    setDraft('');
    send.mutate(history);
  }

  function submit(event) {
    event.preventDefault();
    ask(draft);
  }

  function onKeyDown(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      ask(draft);
    }
  }

  const time = (at) => (at ? new Date(at).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }) : '');

  return (
    <div className={`website-chat lsc${open ? ' is-open' : ''}`}>
      {open && (
        <section
          className="lsc-panel"
          id={panelId}
          role="dialog"
          aria-labelledby={titleId}
          onKeyDown={(event) => {
            if (event.key === 'Escape') setOpen(false);
          }}
        >
          <header className="lsc-head">
            <span className="lsc-avatar" aria-hidden="true">
              <img src="/logo.svg" alt="" />
            </span>
            <div className="lsc-title">
              <strong id={titleId}>{hotelName}</strong>
              <span>
                <i aria-hidden="true" /> Concierge · replies in seconds
              </span>
            </div>
            {messages.length > 0 && (
              <button type="button" className="lsc-icon" onClick={() => setMessages([])} aria-label="Start a new conversation" title="New conversation">
                <RotateCcw size={16} />
              </button>
            )}
            <button type="button" className="lsc-icon" onClick={() => setOpen(false)} aria-label="Close chat">
              <X size={18} />
            </button>
          </header>

          <div className="lsc-messages" ref={listRef} role="log" aria-live="polite" aria-relevant="additions" aria-busy={send.isPending}>
            <div className="lsc-msg model">
              <div className="lsc-bubble" dir="auto">
                <p>
                  Welcome to <strong>{hotelName}</strong> ✨
                </p>
                <p>I can help with rooms and rates, guest services, bookings and contact details — in English or Urdu.</p>
              </div>
            </div>

            {!messages.length && (
              <div className="lsc-suggest" aria-label="Suggested questions">
                {SUGGESTIONS.map((text) => (
                  <button key={text} type="button" onClick={() => ask(text)}>
                    {text}
                  </button>
                ))}
              </div>
            )}

            {messages.map((message, index) => (
              <div key={`${index}-${message.role}`} className={`lsc-msg ${message.role}${message.error ? ' is-error' : ''}`}>
                <div className="lsc-bubble" dir="auto">
                  {message.role === 'user' ? <p>{message.text}</p> : <RichText text={message.text} />}
                </div>
                {message.at && <time>{time(message.at)}</time>}
              </div>
            ))}

            {send.isPending && (
              <div className="lsc-msg model" role="status" aria-label="The concierge is typing">
                <div className="lsc-bubble lsc-typing">
                  <span />
                  <span />
                  <span />
                </div>
              </div>
            )}
          </div>

          <form className="lsc-form" onSubmit={submit} aria-label="Ask the hotel assistant">
            <textarea
              ref={inputRef}
              aria-label="Ask the hotel assistant"
              autoComplete="off"
              autoFocus
              dir="auto"
              maxLength={MAX_MESSAGE_LENGTH}
              name="message"
              placeholder="Ask about rooms, services, booking…"
              rows={1}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={onKeyDown}
            />
            <button type="submit" className="lsc-send" disabled={send.isPending || !draft.trim()} aria-label="Send message" aria-busy={send.isPending}>
              <ArrowUp size={18} />
            </button>
          </form>
          <p className="lsc-foot">AI concierge · answers use the hotel&apos;s published information</p>
        </section>
      )}

      <button
        className="lsc-launch"
        type="button"
        aria-label={open ? 'Close hotel assistant' : 'Open hotel assistant'}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="lsc-launch-icon" aria-hidden="true">
          {open ? <X size={20} /> : <ConciergeBell size={20} />}
        </span>
        <span className="lsc-launch-label">{open ? 'Close' : 'Concierge'}</span>
      </button>
    </div>
  );
}
