
import React, { useState, useRef, useEffect, useCallback } from 'react';
import type { ChatMessage } from '../types';
import { getChatResponse } from '../services/geminiService';
import { ChatBubbleIcon, XMarkIcon } from './icons';

export const Chatbot: React.FC = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [useSearch, setUseSearch] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(scrollToBottom, [messages]);

    const handleSend = useCallback(async () => {
        if (input.trim() === '' || isLoading) return;

        const userMessage: ChatMessage = { role: 'user', parts: [{ text: input }] };
        setMessages(prev => [...prev, userMessage]);
        setInput('');
        setIsLoading(true);

        const chatHistory = messages.map(m => ({
            role: m.role,
            parts: m.parts.map(p => ({ text: p.text }))
        }));

        const { text: responseText, sources } = await getChatResponse(chatHistory, input, useSearch);

        const modelMessage: ChatMessage = { role: 'model', parts: [{ text: responseText }], sources };
        setMessages(prev => [...prev, modelMessage]);
        setIsLoading(false);
    }, [input, isLoading, messages, useSearch]);
    
    const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            handleSend();
        }
    };

    return (
        <>
            <button
                onClick={() => setIsOpen(true)}
                className="fixed bottom-6 left-6 bg-blue-600 text-white p-4 rounded-full shadow-lg hover:bg-blue-700 transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:ring-offset-gray-900"
                aria-label="افتح المساعد الذكي"
            >
                <ChatBubbleIcon className="w-8 h-8" />
            </button>

            {isOpen && (
                <div className="fixed bottom-24 left-6 w-full max-w-md h-[70vh] bg-gray-800/80 backdrop-blur-sm shadow-2xl rounded-xl flex flex-col z-50 text-white">
                    <header className="flex items-center justify-between p-4 border-b border-gray-700">
                        <h2 className="text-xl font-bold">المساعد الذكي</h2>
                        <button onClick={() => setIsOpen(false)} className="text-gray-400 hover:text-white">
                            <XMarkIcon className="w-6 h-6" />
                        </button>
                    </header>
                    
                    <div className="flex-1 p-4 overflow-y-auto space-y-4">
                        {messages.map((msg, index) => (
                            <div key={index} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                <div className={`max-w-xs md:max-w-sm rounded-lg px-4 py-2 ${msg.role === 'user' ? 'bg-blue-600' : 'bg-gray-700'}`}>
                                    <p className="whitespace-pre-wrap">{msg.parts[0].text}</p>
                                    {msg.sources && msg.sources.length > 0 && (
                                        <div className="mt-2 pt-2 border-t border-gray-600">
                                            <h4 className="text-xs font-bold mb-1 text-gray-300">المصادر:</h4>
                                            <ul className="text-xs space-y-1">
                                                {msg.sources.map((source, i) => (
                                                    <li key={i}>
                                                        <a href={source.uri} target="_blank" rel="noopener noreferrer" className="text-blue-300 hover:underline">
                                                            {i + 1}. {source.title}
                                                        </a>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}
                         {isLoading && (
                            <div className="flex justify-start">
                                <div className="max-w-xs md:max-w-sm rounded-lg px-4 py-2 bg-gray-700 flex items-center gap-2">
                                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse [animation-delay:-0.3s]"></div>
                                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse [animation-delay:-0.15s]"></div>
                                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse"></div>
                                </div>
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>

                    <footer className="p-4 border-t border-gray-700">
                        <div className="flex items-center justify-center mb-2">
                             <label className="flex items-center cursor-pointer text-sm text-gray-300">
                                <input type="checkbox" checked={useSearch} onChange={() => setUseSearch(!useSearch)} className="form-checkbox h-4 w-4 bg-gray-700 border-gray-600 text-blue-600 focus:ring-blue-600" />
                                <span className="mr-2">البحث في جوجل للمعلومات الحديثة</span>
                            </label>
                        </div>
                        <div className="flex gap-2">
                            <input
                                type="text"
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                onKeyPress={handleKeyPress}
                                placeholder="اسأل أي شيء..."
                                className="flex-1 bg-gray-700 text-white rounded-lg border-gray-600 focus:ring-blue-500 focus:border-blue-500"
                                disabled={isLoading}
                            />
                            <button onClick={handleSend} disabled={isLoading || input.trim() === ''} className="bg-blue-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-blue-700 disabled:bg-gray-500">
                                إرسال
                            </button>
                        </div>
                    </footer>
                </div>
            )}
        </>
    );
};
