import { useState, useEffect, useCallback } from 'react';
import type { Config, Conversation, Message } from './types';

const STORAGE_KEYS = {
  CONFIG: 'gandalf-config',
  CONVOS: 'gandalf-convos',
};

function generateId(): string {
  return 'conv_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

function escapeHtml(text: string): string {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Config Screen Component
function ConfigScreen({ onSave }: { onSave: (config: Config) => void }) {
  const [gatewayUrl, setGatewayUrl] = useState('https://assistant.ashiknesin.com/v1/chat/completions');
  const [gatewayToken, setGatewayToken] = useState('');
  const [agentId, setAgentId] = useState('gandalf');
  const [basicUser, setBasicUser] = useState('');
  const [basicPass, setBasicPass] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const config: Config = {
      gatewayUrl,
      gatewayToken,
      agentId,
      basicAuth: basicUser && basicPass ? { username: basicUser, password: basicPass } : undefined,
    };
    localStorage.setItem(STORAGE_KEYS.CONFIG, JSON.stringify(config));
    onSave(config);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 w-full max-w-md">
        <h1 className="text-xl font-semibold mb-4">Configure Gandalf</h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Gateway URL</label>
            <input
              type="url"
              value={gatewayUrl}
              onChange={(e) => setGatewayUrl(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Gateway Token</label>
            <input
              type="password"
              value={gatewayToken}
              onChange={(e) => setGatewayToken(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Agent ID</label>
            <input
              type="text"
              value={agentId}
              onChange={(e) => setAgentId(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>
          <div className="border-t pt-4 mt-4">
            <p className="text-sm text-gray-500 mb-3">Basic Auth (optional)</p>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Username"
                value={basicUser}
                onChange={(e) => setBasicUser(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <input
                type="password"
                placeholder="Password"
                value={basicPass}
                onChange={(e) => setBasicPass(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
          <button
            type="submit"
            className="w-full bg-blue-600 text-white py-2 rounded-md hover:bg-blue-700 transition-colors text-sm font-medium"
          >
            Save & Connect
          </button>
        </form>
      </div>
    </div>
  );
}

// Sidebar Component
function Sidebar({
  conversations,
  activeId,
  onSelect,
  onNew,
  onLogout,
}: {
  conversations: Record<string, Conversation>;
  activeId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  onLogout: () => void;
}) {
  const entries = Object.entries(conversations).sort((a, b) => b[1].updatedAt - a[1].updatedAt);

  return (
    <div className="w-64 bg-white border-r border-gray-200 flex flex-col h-full">
      <div className="p-4 border-b border-gray-200 flex items-center justify-between">
        <span className="font-semibold text-gray-800">Gandalf</span>
        <button
          onClick={onLogout}
          className="text-xs text-gray-400 hover:text-gray-600"
          title="Logout"
        >
          Logout
        </button>
      </div>
      <button
        onClick={onNew}
        className="mx-3 my-3 py-2 bg-blue-600 text-white rounded-md text-sm hover:bg-blue-700 transition-colors"
      >
        + New Chat
      </button>
      <div className="flex-1 overflow-y-auto px-2">
        {entries.length === 0 ? (
          <p className="text-gray-400 text-sm text-center py-6">No conversations</p>
        ) : (
          entries.map(([id, conv]) => (
            <button
              key={id}
              onClick={() => onSelect(id)}
              className={`w-full text-left px-3 py-2 rounded-md text-sm mb-1 transition-colors ${
                id === activeId
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              {conv.title || 'New Conversation'}
            </button>
          ))
        )}
      </div>
    </div>
  );
}

// Message Component
function MessageBubble({ message }: { message: Message }) {
  if (message.role === 'user') {
    return (
      <div className="flex justify-end mb-3">
        <div className="bg-blue-600 text-white px-4 py-2 rounded-2xl rounded-br-md max-w-[70%] text-sm">
          {message.content}
        </div>
      </div>
    );
  }

  return (
    <div className="mb-3">
      {message.tool_calls?.map((tc, i) => (
        <div key={i} className="bg-amber-50 border-l-2 border-amber-400 p-3 rounded-r-md mb-2 text-xs">
          <span className="font-medium text-amber-700">{tc.function?.name || 'tool'}</span>
          {tc.function?.arguments && (
            <pre className="mt-1 text-amber-600 overflow-x-auto">
              {JSON.stringify(tc.function.arguments, null, 2)}
            </pre>
          )}
        </div>
      ))}
      <div className="bg-white border border-gray-200 px-4 py-3 rounded-2xl rounded-bl-md max-w-[80%] text-sm shadow-sm">
        {message.content || <span className="text-gray-400">...</span>}
      </div>
    </div>
  );
}

// Chat Area Component
function ChatArea({
  conversation,
  onSend,
  isLoading,
}: {
  conversation: Conversation | null;
  onSend: (content: string) => void;
  isLoading: boolean;
}) {
  const [input, setInput] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim() && !isLoading) {
      onSend(input.trim());
      setInput('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  if (!conversation) {
    return (
      <div className="flex-1 flex items-center justify-center text-gray-400">
        Start a new conversation
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-full">
      <div className="px-6 py-4 border-b border-gray-200 bg-white">
        <h2 className="font-medium text-gray-800">{conversation.title || 'New Conversation'}</h2>
      </div>

      <div className="flex-1 overflow-y-auto p-6 bg-gray-50">
        {conversation.messages.length === 0 ? (
          <div className="text-center text-gray-400 py-12">Ask Gandalf anything...</div>
        ) : (
          conversation.messages.map((msg, i) => <MessageBubble key={i} message={msg} />)
        )}
        {isLoading && (
          <div className="text-gray-400 text-sm">Gandalf is thinking...</div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="p-4 border-t border-gray-200 bg-white">
        <div className="flex gap-3 max-w-3xl mx-auto">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask Gandalf..."
            rows={1}
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="px-5 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
          >
            Send
          </button>
        </div>
      </form>
    </div>
  );
}

// Main App
export default function App() {
  const [config, setConfig] = useState<Config | null>(null);
  const [conversations, setConversations] = useState<Record<string, Conversation>>({});
  const [activeId, setActiveId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Load config and conversations from localStorage
  useEffect(() => {
    const savedConfig = localStorage.getItem(STORAGE_KEYS.CONFIG);
    if (savedConfig) {
      try {
        setConfig(JSON.parse(savedConfig));
      } catch {
        localStorage.removeItem(STORAGE_KEYS.CONFIG);
      }
    }

    const savedConvos = localStorage.getItem(STORAGE_KEYS.CONVOS);
    if (savedConvos) {
      try {
        const convos = JSON.parse(savedConvos);
        setConversations(convos);
        const entries = Object.entries(convos).sort((a, b) => b[1].updatedAt - a[1].updatedAt);
        if (entries.length > 0) {
          setActiveId(entries[0][0]);
        }
      } catch {
        localStorage.removeItem(STORAGE_KEYS.CONVOS);
      }
    }
  }, []);

  // Save conversations to localStorage
  useEffect(() => {
    if (Object.keys(conversations).length > 0) {
      localStorage.setItem(STORAGE_KEYS.CONVOS, JSON.stringify(conversations));
    }
  }, [conversations]);

  const handleNewConversation = useCallback(() => {
    const id = generateId();
    const newConv: Conversation = {
      id,
      title: 'New Conversation',
      messages: [],
      updatedAt: Date.now(),
    };
    setConversations((prev) => ({ ...prev, [id]: newConv }));
    setActiveId(id);
  }, []);

  const handleSendMessage = useCallback(
    async (content: string) => {
      if (!config || !activeId) return;

      // Add user message
      setConversations((prev) => {
        const conv = prev[activeId];
        if (!conv) return prev;
        const updated = {
          ...prev,
          [activeId]: {
            ...conv,
            messages: [...conv.messages, { role: 'user' as const, content }],
            title: conv.messages.length === 0 ? content.slice(0, 50) + (content.length > 50 ? '...' : '') : conv.title,
            updatedAt: Date.now(),
          },
        };
        return updated;
      });

      setIsLoading(true);

      try {
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${config.gatewayToken}`,
          'x-openclaw-agent-id': config.agentId,
        };

        if (config.basicAuth?.username && config.basicAuth?.password) {
          const creds = btoa(`${config.basicAuth.username}:${config.basicAuth.password}`);
          headers['X-Basic-Auth'] = `Basic ${creds}`;
        }

        // Get current conversation messages for the request
        const currentConv = conversations[activeId];
        const messages = [...(currentConv?.messages || []), { role: 'user' as const, content }];

        const response = await fetch(config.gatewayUrl, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            model: `openclaw:${config.agentId}`,
            messages: messages.map((m) => ({ role: m.role, content: m.content })),
            stream: false,
            user: activeId,
          }),
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${await response.text()}`);
        }

        const data = await response.json();
        const assistantMsg = data.choices?.[0]?.message || { content: '(no response)' };

        setConversations((prev) => {
          const conv = prev[activeId];
          if (!conv) return prev;
          return {
            ...prev,
            [activeId]: {
              ...conv,
              messages: [...conv.messages, { role: 'user' as const, content }, assistantMsg],
              updatedAt: Date.now(),
            },
          };
        });
      } catch (err) {
        console.error('Failed to send message:', err);
        alert('Error: ' + (err instanceof Error ? err.message : 'Unknown error'));
      } finally {
        setIsLoading(false);
      }
    },
    [config, activeId, conversations]
  );

  const handleLogout = () => {
    localStorage.removeItem(STORAGE_KEYS.CONFIG);
    setConfig(null);
  };

  // Show config screen if not configured
  if (!config) {
    return <ConfigScreen onSave={setConfig} />;
  }

  const activeConversation = activeId ? conversations[activeId] : null;

  return (
    <div className="h-screen flex bg-gray-50">
      <Sidebar
        conversations={conversations}
        activeId={activeId}
        onSelect={setActiveId}
        onNew={handleNewConversation}
        onLogout={handleLogout}
      />
      <ChatArea
        conversation={activeConversation}
        onSend={handleSendMessage}
        isLoading={isLoading}
      />
    </div>
  );
}
