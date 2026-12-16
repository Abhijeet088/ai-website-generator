import React, { useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';

const ResultActions = ({ textContent, imageUrl, downloadFilename = 'quickai-output.png', provider }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!textContent) return;
    try {
      await navigator.clipboard.writeText(textContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored if blocked by browser permissions
    }
  };

  const handleDownload = () => {
    const a = document.createElement('a');
    if (imageUrl) {
      a.href = imageUrl;
      a.download = downloadFilename;
    } else if (textContent) {
      const blob = new Blob([textContent], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      a.href = url;
      a.download = downloadFilename;
      a.click();
      URL.revokeObjectURL(url);
      return;
    }
    a.click();
  };

  return (
    <div className='flex items-center gap-2'>
      {provider && (
        <span className='text-[11px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-medium'>
          {provider === 'openai' ? 'OpenAI' : provider === 'gemini' ? 'Gemini AI' : 'Local Engine'}
        </span>
      )}
      {textContent && (
        <button
          type='button'
          onClick={handleCopy}
          className='flex items-center gap-1 text-xs px-2.5 py-1 rounded border border-gray-200 text-gray-600 hover:bg-gray-50 cursor-pointer'
        >
          {copied ? <Check className='w-3.5 h-3.5 text-green-600' /> : <Copy className='w-3.5 h-3.5' />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      )}
      {(imageUrl || textContent) && (
        <button
          type='button'
          onClick={handleDownload}
          className='flex items-center gap-1 text-xs px-2.5 py-1 rounded border border-gray-200 text-gray-600 hover:bg-gray-50 cursor-pointer'
        >
          <Download className='w-3.5 h-3.5' />
          Download
        </button>
      )}
    </div>
  );
};

export default ResultActions;
