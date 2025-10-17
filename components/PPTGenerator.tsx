import React, { useState } from 'react';
import { Slide } from '../types';
import { generatePresentation } from '../services/geminiService';
import PresentationView from './PresentationView';

const PPTGenerator: React.FC = () => {
  const [topic, setTopic] = useState('Anatomy of the Human Heart');
  const [numSlides, setNumSlides] = useState(10);
  const [slides, setSlides] = useState<Slide[] | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadingMessage, setLoadingMessage] = useState('');

  const handleGenerate = async () => {
    if (!topic.trim()) {
      setError('Please enter a topic.');
      return;
    }
    setIsLoading(true);
    setError(null);
    setSlides(null);
    setLoadingMessage('Initializing generation...');

    try {
      const generatedSlides = await generatePresentation(topic, numSlides, setLoadingMessage);
      setSlides(generatedSlides);
    } catch (e) {
      console.error(e);
      const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
      setError(`Failed to generate presentation. ${errorMessage}`);
    } finally {
      setIsLoading(false);
      setLoadingMessage('');
    }
  };
  
  const handleReset = () => {
    setSlides(null);
    setError(null);
    setTopic('Anatomy of the Human Heart');
    setNumSlides(10);
  };

  if (isLoading) {
    return (
      <div className="w-full max-w-4xl mx-auto flex flex-col items-center justify-center text-center bg-white dark:bg-slate-800 p-8 rounded-lg shadow-lg" style={{minHeight: '60vh'}}>
        <svg className="animate-spin h-10 w-10 sm:h-12 sm:w-12 text-blue-600 dark:text-blue-400 mb-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
        <h2 className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-white mb-2">Generating Your Presentation...</h2>
        <p className="text-gray-600 dark:text-gray-400 animate-pulse">{loadingMessage}</p>
      </div>
    );
  }

  if (slides) {
    return <PresentationView slides={slides} onReset={handleReset} />;
  }

  return (
    <div className="w-full max-w-4xl mx-auto bg-white dark:bg-slate-800 p-6 sm:p-8 rounded-lg shadow-lg">
      <h2 className="text-2xl sm:text-3xl font-bold text-gray-800 dark:text-white mb-2">Create a New Medical Presentation</h2>
      <p className="text-gray-600 dark:text-gray-400 mb-8">Enter a topic and select the number of slides, and K AI will generate a complete presentation for you.</p>

      {error && <div className="my-4 text-center text-red-500 bg-red-100 dark:text-red-400 dark:bg-red-900/50 p-3 rounded-lg">{error}</div>}

      <div className="space-y-6">
        <div>
          <label htmlFor="topic" className="block text-base sm:text-lg font-semibold text-gray-700 dark:text-gray-300 mb-2">Presentation Topic</label>
          <input
            id="topic"
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="e.g., The Human Nervous System"
            className="w-full p-3 border border-gray-300 dark:border-slate-600 dark:bg-slate-700 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
          />
        </div>

        <div>
          <label htmlFor="numSlides" className="block text-base sm:text-lg font-semibold text-gray-700 dark:text-gray-300 mb-2">Number of Slides ({numSlides})</label>
          <input
            id="numSlides"
            type="range"
            min="3"
            max="15"
            value={numSlides}
            onChange={(e) => setNumSlides(Number(e.target.value))}
            className="w-full h-2 bg-gray-200 dark:bg-slate-600 rounded-lg appearance-none cursor-pointer accent-blue-500"
          />
        </div>
      </div>

      <div className="mt-10 text-center">
        <button
          onClick={handleGenerate}
          disabled={isLoading}
          className="bg-blue-500 text-white font-bold rounded-lg px-6 py-3 text-lg sm:px-8 sm:py-4 sm:text-xl hover:bg-blue-600 disabled:bg-gray-400 disabled:cursor-not-allowed transition-all transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-slate-800"
        >
          Generate Presentation
        </button>
      </div>
    </div>
  );
};

export default PPTGenerator;