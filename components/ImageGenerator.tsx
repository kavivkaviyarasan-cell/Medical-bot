
import React, { useState } from 'react';
import { generateMedicalImage } from '../services/geminiService';

const ImageGenerator: React.FC = () => {
  const [prompt, setPrompt] = useState('');
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedbackGiven, setFeedbackGiven] = useState(false);

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      setError('Please enter a prompt.');
      return;
    }
    setIsLoading(true);
    setError(null);
    setImageUrl(null);
    setFeedbackGiven(false); // Reset feedback on new generation

    try {
      const url = await generateMedicalImage(prompt);
      setImageUrl(url);
    } catch (e) {
      console.error(e);
      const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleGenerate();
    }
  };

  const handleFeedback = (isGood: boolean) => {
    setFeedbackGiven(true);
    // In a real application, this feedback would be sent to a server
    // for model retraining or analysis.
    console.log(`Feedback for prompt "${prompt}": ${isGood ? 'Good' : 'Bad'}`);
  };

  return (
    <div className="flex flex-col h-full p-4 sm:p-6 bg-white dark:bg-slate-800">
      <div className="flex-shrink-0 mb-6">
        <h2 className="text-2xl sm:text-2xl font-bold text-gray-800 dark:text-white mb-2">Medical Image Generator</h2>
        <p className="text-gray-600 dark:text-gray-400 text-sm sm:text-base">
          Describe a medical concept, organ, or condition to generate a visual representation. 
          For example, "a cross-section of the human heart".
        </p>
      </div>

      <div className="flex flex-col sm:flex-row items-center sm:space-x-4 mb-6">
        <input
          type="text"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder="Enter a medical prompt..."
          className="w-full mb-2 sm:mb-0 flex-1 p-3 border border-gray-300 dark:border-slate-600 dark:bg-slate-700 dark:text-white rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
          disabled={isLoading}
        />
        <button
          onClick={handleGenerate}
          disabled={isLoading || !prompt.trim()}
          className="w-full sm:w-auto bg-blue-500 text-white font-semibold rounded-full px-6 py-3 hover:bg-blue-600 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-slate-800"
        >
          {isLoading ? 'Generating...' : 'Generate'}
        </button>
      </div>

      {error && <div className="my-4 text-center text-red-500 bg-red-100 dark:text-red-400 dark:bg-red-900/50 p-3 rounded-lg">{error}</div>}

      <div className="flex-1 flex flex-col items-center justify-center bg-gray-100 dark:bg-slate-900 rounded-lg border-2 border-dashed border-gray-300 dark:border-slate-700 p-4">
        <div className="w-full h-full flex items-center justify-center">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center text-gray-600 dark:text-gray-400">
              <div className="w-24 h-24 sm:w-32 sm:h-32" style={{ perspective: '1000px' }}>
                <div className="relative w-full h-full animate-cube-spin" style={{ transformStyle: 'preserve-3d' }}>
                  <div className="absolute w-full h-full border-2 border-blue-400 bg-blue-500/10 rounded-lg" style={{ transform: 'rotateY(0deg) translateZ(calc(var(--cube-size, 1) * 48px))' }}></div>
                  <div className="absolute w-full h-full border-2 border-blue-400 bg-blue-500/10 rounded-lg" style={{ transform: 'rotateY(90deg) translateZ(calc(var(--cube-size, 1) * 48px))' }}></div>
                  <div className="absolute w-full h-full border-2 border-blue-400 bg-blue-500/10 rounded-lg" style={{ transform: 'rotateY(180deg) translateZ(calc(var(--cube-size, 1) * 48px))' }}></div>
                  <div className="absolute w-full h-full border-2 border-blue-400 bg-blue-500/10 rounded-lg" style={{ transform: 'rotateY(-90deg) translateZ(calc(var(--cube-size, 1) * 48px))' }}></div>
                  <div className="absolute w-full h-full border-2 border-blue-400 bg-blue-500/10 rounded-lg" style={{ transform: 'rotateX(90deg) translateZ(calc(var(--cube-size, 1) * 48px))' }}></div>
                  <div className="absolute w-full h-full border-2 border-blue-400 bg-blue-500/10 rounded-lg" style={{ transform: 'rotateX(-90deg) translateZ(calc(var(--cube-size, 1) * 48px))' }}></div>
                </div>
              </div>
              <p className="mt-8 font-semibold text-base sm:text-lg text-gray-700 dark:text-gray-300">Synthesizing medical image...</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">Constructing visual data from prompt.</p>
            </div>
          ) : imageUrl ? (
            <img src={imageUrl} alt={prompt} className="max-w-full max-h-full object-contain rounded-lg" />
          ) : (
            <div className="text-center text-gray-500 dark:text-gray-400">
              <svg xmlns="http://www.w3.org/2000/svg" className="mx-auto h-12 w-12 sm:h-16 sm:w-16 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <p className="mt-2 font-semibold">Your generated image will appear here</p>
            </div>
          )}
        </div>
        
        {imageUrl && !isLoading && (
          <div className="flex-shrink-0 mt-4 text-center">
            {feedbackGiven ? (
              <p className="text-green-600 dark:text-green-400 font-semibold">Thank you for your feedback!</p>
            ) : (
              <>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-2 font-semibold">Supervised Learning: Is this image medically accurate?</p>
                <div className="flex justify-center gap-4">
                  <button onClick={() => handleFeedback(true)} className="flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 dark:bg-green-900/50 dark:text-green-300 rounded-full hover:bg-green-200 dark:hover:bg-green-800 transition-colors">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M2 10.5a1.5 1.5 0 113 0v6a1.5 1.5 0 01-3 0v-6zM6 10.333V17a1 1 0 001 1h6.758a1 1 0 00.97-1.22l-1.938-6.574A1 1 0 0012.758 9H9.5a1.5 1.5 0 01-1.5-1.5V5.833a1 1 0 00-1-1H4a1 1 0 00-1 1v5.333a1.5 1.5 0 011.5 1.5h1.5z" /></svg>
                    <span>Yes</span>
                  </button>
                  <button onClick={() => handleFeedback(false)} className="flex items-center gap-2 px-4 py-2 bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300 rounded-full hover:bg-red-200 dark:hover:bg-red-800 transition-colors">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M18 9.5a1.5 1.5 0 11-3 0v-6a1.5 1.5 0 013 0v6zM14 9.667V3a1 1 0 00-1-1h-6.758a1 1 0 00-.97 1.22l1.938 6.574A1 1 0 008.242 11H10.5a1.5 1.5 0 011.5 1.5v2.667a1 1 0 001 1h2a1 1 0 001-1V9.667a1.5 1.5 0 01-1.5-1.5h-1.5z" /></svg>
                    <span>No</span>
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ImageGenerator;