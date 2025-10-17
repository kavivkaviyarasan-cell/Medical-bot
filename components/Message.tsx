
import React from 'react';
import { Message, Role } from '../types';

interface MessageProps {
  message: Message;
  onFeedback?: (feedback: 'good' | 'bad') => void;
}

const UserIcon: React.FC = () => (
  <div className="w-8 h-8 rounded-full bg-slate-500 dark:bg-slate-600 flex-shrink-0 flex items-center justify-center">
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-white" viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
    </svg>
  </div>
);

const ModelIcon: React.FC = () => (
  <div className="w-8 h-8 rounded-full bg-blue-500 flex-shrink-0 flex items-center justify-center">
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-white" viewBox="0 0 20 20" fill="currentColor">
      <path d="M10 3.5a1.5 1.5 0 013 0V4a1 1 0 001 1h3a1 1 0 011 1v3a1 1 0 01-1 1h-.5a1.5 1.5 0 000 3h.5a1 1 0 011 1v3a1 1 0 01-1 1h-3a1 1 0 00-1 1v.5a1.5 1.5 0 01-3 0v-.5a1 1 0 00-1-1H6a1 1 0 01-1-1v-3a1 1 0 011-1h.5a1.5 1.5 0 000-3H6a1 1 0 01-1-1V6a1 1 0 011-1h3a1 1 0 001-1v-.5z" />
    </svg>
  </div>
);


const MessageComponent: React.FC<MessageProps> = ({ message, onFeedback }) => {
  const isUser = message.role === Role.USER;

  const containerClasses = `flex items-start gap-3 my-4 ${isUser ? 'justify-end' : ''}`;
  const bubbleClasses = `max-w-xl p-3 sm:p-4 rounded-xl shadow-sm ${isUser ? 'bg-blue-100 dark:bg-blue-900 text-gray-800 dark:text-gray-200 rounded-br-none' : 'bg-gray-200 dark:bg-slate-700 text-gray-800 dark:text-gray-200 rounded-bl-none'}`;

  // Basic markdown-like formatting for bold text
  const formatText = (text: string) => {
    return text.split('**').map((part, index) => 
      index % 2 === 1 ? <strong key={index} className="font-semibold">{part}</strong> : part
    );
  };

  const hasFeedback = message.feedback !== undefined && message.feedback !== null;

  return (
    <div className={containerClasses}>
      {!isUser && <ModelIcon />}
      <div className="group relative">
        <div className={bubbleClasses}>
          {isUser && message.imageUrl && (
            <img src={message.imageUrl} alt="User upload" className="rounded-lg mb-2 max-w-xs" />
          )}
          {message.text && <p className="text-base whitespace-pre-wrap">{formatText(message.text)}</p>}
        </div>
        {!isUser && onFeedback && (
          <div className={`absolute -bottom-2 right-2 flex items-center gap-1 transition-opacity duration-300 ${hasFeedback ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
            <button
              onClick={() => onFeedback('good')}
              disabled={hasFeedback}
              className={`p-1 rounded-full text-gray-500 hover:text-green-600 hover:bg-green-100 dark:hover:bg-green-800 dark:hover:text-green-300 disabled:opacity-70 disabled:hover:bg-transparent ${message.feedback === 'good' ? 'bg-green-100 dark:bg-green-800 text-green-600 dark:text-green-300' : ''}`}
              aria-label="Good response"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path d="M2 10.5a1.5 1.5 0 113 0v6a1.5 1.5 0 01-3 0v-6zM6 10.333V17a1 1 0 001 1h6.758a1 1 0 00.97-1.22l-1.938-6.574A1 1 0 0012.758 9H9.5a1.5 1.5 0 01-1.5-1.5V5.833a1 1 0 00-1-1H4a1 1 0 00-1 1v5.333a1.5 1.5 0 011.5 1.5h1.5z" />
              </svg>
            </button>
            <button
              onClick={() => onFeedback('bad')}
              disabled={hasFeedback}
              className={`p-1 rounded-full text-gray-500 hover:text-red-600 hover:bg-red-100 dark:hover:bg-red-800 dark:hover:text-red-300 disabled:opacity-70 disabled:hover:bg-transparent ${message.feedback === 'bad' ? 'bg-red-100 dark:bg-red-800 text-red-600 dark:text-red-300' : ''}`}
              aria-label="Bad response"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path d="M18 9.5a1.5 1.5 0 11-3 0v-6a1.5 1.5 0 013 0v6zM14 9.667V3a1 1 0 00-1-1h-6.758a1 1 0 00-.97 1.22l1.938 6.574A1 1 0 008.242 11H10.5a1.5 1.5 0 011.5 1.5v2.667a1 1 0 001 1h2a1 1 0 001-1V9.667a1.5 1.5 0 01-1.5-1.5h-1.5z" />
              </svg>
            </button>
          </div>
        )}
      </div>
      {isUser && <UserIcon />}
    </div>
  );
};

export default MessageComponent;