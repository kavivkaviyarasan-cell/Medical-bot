import React, { useState, useRef } from 'react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { Slide } from '../types';

interface PresentationViewProps {
  slides: Slide[];
  onReset: () => void;
}

const SlideComponent: React.FC<{ slide: Slide, isVisible: boolean }> = ({ slide, isVisible }) => {
  return (
    <div
      className={`absolute inset-0 transform transition-all duration-500 ease-in-out ${isVisible ? 'opacity-100 scale-100' : 'opacity-0 scale-95 pointer-events-none'}`}
    >
      <div className="w-full h-full bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 rounded-lg shadow-inner flex flex-col p-4 sm:p-6 md:p-8 aspect-[16/9]">
        <h3 className="text-xl sm:text-2xl md:text-4xl font-bold text-blue-700 dark:text-blue-400 mb-2 sm:mb-4 md:mb-6 flex-shrink-0 break-words">{slide.title}</h3>
        <div className="flex-1 flex flex-col md:flex-row gap-2 sm:gap-4 md:gap-6 overflow-hidden">
          <ul className="flex-1 text-sm sm:text-base md:text-2xl text-gray-700 dark:text-gray-300 space-y-1 sm:space-y-2 md:space-y-4 list-disc pl-5 md:pl-8">
            {slide.content.map((point, i) => (
              <li key={i} className="break-words">{point}</li>
            ))}
          </ul>
          {slide.imageUrl && (
            <div className="flex-1 flex items-center justify-center bg-slate-50 dark:bg-slate-900 rounded-md overflow-hidden min-h-0">
              <img src={slide.imageUrl} alt={slide.image_prompt} className="max-w-full max-h-full object-contain" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const PresentationView: React.FC<PresentationViewProps> = ({ slides, onReset }) => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isDownloading, setIsDownloading] = useState(false);
  const slideRefs = useRef<(HTMLDivElement | null)[]>([]);

  const goToNext = () => {
    setCurrentSlide(prev => Math.min(prev + 1, slides.length - 1));
  };

  const goToPrev = () => {
    setCurrentSlide(prev => Math.max(prev - 1, 0));
  };

  const downloadPdf = async () => {
    setIsDownloading(true);
    const pdf = new jsPDF({
      orientation: 'landscape',
      unit: 'px',
      format: [1280, 720] // 16:9 aspect ratio
    });

    for (let i = 0; i < slides.length; i++) {
      const slideElement = slideRefs.current[i];
      if (slideElement) {
        const canvas = await html2canvas(slideElement, { scale: 2, logging: false, useCORS: true, backgroundColor: '#ffffff' });
        const imgData = canvas.toDataURL('image/png');
        
        if (i > 0) {
          pdf.addPage([1280, 720], 'landscape');
        }
        pdf.addImage(imgData, 'PNG', 0, 0, 1280, 720);
      }
    }
    
    pdf.save(`K_AI_Presentation_${Date.now()}.pdf`);
    setIsDownloading(false);
  };

  return (
    <div className="w-full max-w-7xl mx-auto flex flex-col items-center">
      <div style={{ position: 'fixed', left: '-9999px', top: '-9999px', zIndex: -1 }}>
        {slides.map((slide, index) => (
           <div key={index} ref={el => { slideRefs.current[index] = el; }} style={{ width: '1280px', height: '720px' }}>
              <div className="w-full h-full bg-white flex flex-col p-12">
                <h3 className="text-5xl font-bold text-blue-700 mb-8 flex-shrink-0">{slide.title}</h3>
                <div className="flex-1 flex gap-8 overflow-hidden">
                  <ul className="flex-1 text-3xl text-gray-700 space-y-6 list-disc pl-10">
                    {slide.content.map((point, i) => <li key={i}>{point}</li>)}
                  </ul>
                  {slide.imageUrl && (
                    <div className="flex-1 flex items-center justify-center bg-slate-50 rounded-md overflow-hidden">
                      <img src={slide.imageUrl} alt={slide.image_prompt} className="max-w-full max-h-full object-contain" />
                    </div>
                  )}
                </div>
              </div>
            </div>
        ))}
      </div>

      <div className="w-full relative aspect-[16/9] mb-4">
        {slides.map((slide, index) => (
          <SlideComponent key={index} slide={slide} isVisible={index === currentSlide} />
        ))}
      </div>

      <div className="w-full flex flex-wrap justify-between items-center bg-white dark:bg-slate-800 p-3 sm:p-4 rounded-lg shadow-md gap-2">
        <button
          onClick={onReset}
          className="bg-gray-200 dark:bg-slate-700 dark:text-gray-300 dark:hover:bg-slate-600 text-gray-700 font-semibold rounded-lg px-4 py-2 text-sm sm:text-base sm:px-5 sm:py-2 hover:bg-gray-300 transition-colors focus:outline-none focus:ring-2 focus:ring-gray-400"
        >
          New
        </button>
        <div className="flex items-center gap-2 sm:gap-4">
          <button onClick={goToPrev} disabled={currentSlide === 0} className="p-2 rounded-full disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-100 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-300">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
          </button>
          <span className="font-semibold text-gray-700 dark:text-gray-300 text-sm sm:text-base">
            {currentSlide + 1} / {slides.length}
          </span>
          <button onClick={goToNext} disabled={currentSlide === slides.length - 1} className="p-2 rounded-full disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-100 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-300">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
          </button>
        </div>
        <button
          onClick={downloadPdf}
          disabled={isDownloading}
          className="bg-blue-500 text-white font-semibold rounded-lg px-4 py-2 text-sm sm:text-base sm:px-5 sm:py-2 hover:bg-blue-600 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          {isDownloading ? 'Downloading...' : 'Download PDF'}
        </button>
      </div>
    </div>
  );
};

export default PresentationView;