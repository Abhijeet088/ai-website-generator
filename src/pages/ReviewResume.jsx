import { FileText, Sparkles } from 'lucide-react';
import React, { useState } from 'react';
import Markdown from 'react-markdown';
import { useUser } from '@clerk/clerk-react';
import { extractTextFromPdf } from '../services/pdfService';
import { reviewResume } from '../services/aiService';
import { saveCreation } from '../services/storageService';
import ResultActions from '../components/ResultActions';

const ReviewResume = () => {
  const { user } = useUser();
  const [input, setInput] = useState(null);
  const [loading, setLoading] = useState(false);
  const [content, setContent] = useState('');
  const [provider, setProvider] = useState('');
  const [error, setError] = useState('');

  const onSubmitHandler = async (e) => {
    e.preventDefault();
    if (!input || loading) return;

    setLoading(true);
    setError('');
    try {
      const pdfInfo = await extractTextFromPdf(input);
      const result = await reviewResume({
        fileName: input.name,
        extractedText: pdfInfo.text,
        pageCount: pdfInfo.pageCount,
        fileSizeKB: pdfInfo.fileSizeKB,
      });
      setContent(result.content);
      setProvider(result.provider);
      saveCreation(user?.id, {
        prompt: `Review resume: ${input.name}`,
        content: result.content,
        type: 'resume-review',
      });
    } catch {
      setError('Failed to analyze the PDF resume. Please verify the file and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className='h-full overflow-y-scroll p-6 flex items-start flex-wrap gap-4 text-slate-700'>
      {/* left col */}
      <form
        onSubmit={onSubmitHandler}
        className='w-full max-w-lg p-4 bg-white rounded-lg border border-gray-200'
      >
        <div className='flex items-center gap-3'>
          <Sparkles className='w-6 text-[#00DA83]' />
          <h1 className='text-xl font-semibold'>Resume Reviewer</h1>
        </div>
        <p className='mt-6 text-sm font-medium'>Upload Resume</p>

        <input
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              setInput(file);
              setError('');
            }
          }}
          type='file'
          accept='application/pdf'
          className='w-full p-2 px-3 mt-2 outline-none text-sm rounded-md border border-gray-300 text-gray-600'
          required
        />

        <p className='text-xs text-gray-500 font-light mt-1'>
          Supports PDF resume only.
        </p>

        <button
          type='submit'
          disabled={loading}
          className='w-full flex justify-center items-center gap-2 bg-gradient-to-r from-[#00DA83] to-[#009BB3] text-white px-4 py-2 mt-6 text-sm rounded-lg cursor-pointer disabled:opacity-60'
        >
          {loading ? (
            <span className='w-4 h-4 my-0.5 rounded-full border-2 border-t-transparent animate-spin' />
          ) : (
            <FileText className='w-5' />
          )}
          {loading ? 'Analyzing...' : 'Review Resume'}
        </button>

        {error && <p className='mt-3 text-xs text-red-600'>{error}</p>}
      </form>

      {/* Right col */}
      <div className='w-full max-w-lg p-4 bg-white rounded-lg flex flex-col border border-gray-200 min-h-96 max-h-[600px]'>
        <div className='flex items-center justify-between gap-3'>
          <div className='flex items-center gap-3'>
            <FileText className='w-5 h-5 text-[#00DA83]' />
            <h1 className='text-xl font-semibold'>Analysis Results</h1>
          </div>
          {content && (
            <ResultActions
              textContent={content}
              downloadFilename='resume-review.md'
              provider={provider}
            />
          )}
        </div>

        {!content ? (
          <div className='flex-1 flex justify-center items-center'>
            <div className='text-sm flex flex-col items-center gap-5 text-gray-400 text-center'>
              <FileText className='w-9 h-9' />
              <p>Upload a resume and click &quot;Review Resume&quot; to get started</p>
            </div>
          </div>
        ) : (
          <div className='mt-4 flex-1 overflow-y-auto text-sm text-slate-600 pr-1'>
            <div className='reset-tw'>
              <Markdown>{content}</Markdown>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ReviewResume;
