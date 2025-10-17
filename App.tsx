import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import PPTGenerator from './components/PPTGenerator';
import Chatbot from './components/Chatbot';
import ImageGenerator from './components/ImageGenerator';

type Tab = 'ppt' | 'chat' | 'image';
export type Theme = 'light' | 'dark';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<Tab>('ppt');
  const [theme, setTheme] = useState<Theme>(() => {
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  });

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  const tabs = [
    { id: 'ppt', name: 'PPT Generator' },
    { id: 'chat', name: 'Medical Chatbot' },
    { id: 'image', name: 'Image Generator' },
  ];

  const renderContent = () => {
    switch (activeTab) {
      case 'ppt':
        return <PPTGenerator />;
      case 'chat':
        return (
          // Responsive height adjustment for chat window
          <div className="w-full max-w-4xl mx-auto bg-white dark:bg-slate-800 rounded-xl shadow-lg h-[calc(100vh-240px)] sm:h-[75vh] flex flex-col overflow-hidden">
            <Chatbot />
          </div>
        );
      case 'image':
        return (
          // Responsive height adjustment for image generator
          <div className="w-full max-w-4xl mx-auto bg-white dark:bg-slate-800 rounded-xl shadow-lg h-auto sm:h-[75vh] flex flex-col overflow-hidden">
            <ImageGenerator />
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col min-h-screen font-sans bg-gray-100 dark:bg-slate-900">
      <Header theme={theme} setTheme={setTheme} />
      <main className="flex-1 p-4 md:p-6 lg:p-10">
        <div className="max-w-7xl mx-auto">
          <div className="mb-6 border-b border-gray-300 dark:border-gray-700">
            <nav className="-mb-px flex space-x-4 sm:space-x-8 overflow-x-auto" aria-label="Tabs" role="tablist">
              {tabs.map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as Tab)}
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  className={`whitespace-nowrap py-3 sm:py-4 px-1 border-b-2 font-medium text-base sm:text-lg transition-colors ${
                    activeTab === tab.id
                      ? 'border-blue-500 text-blue-600 dark:border-blue-400 dark:text-blue-400'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-200 dark:hover:border-gray-500'
                  }`}
                >
                  {tab.name}
                </button>
              ))}
            </nav>
          </div>

          <div className="mt-4">
            {renderContent()}
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;