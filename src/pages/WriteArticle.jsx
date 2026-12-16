import { Edit, Sparkles } from 'lucide-react';
import React, { useState } from 'react';
import Markdown from 'react-markdown';
import { useUser } from '@clerk/clerk-react';
import { generateArticle } from '../services/aiService';
import { saveCreation } from '../services/storageService';
import ResultActions from '../components/ResultActions';

const ARTICLE_LENGTHS = [
  { length: 800, text: 'Short (500-800 words)' },
  { length: 1200, text: 'Medium (800-1200 words)' },
  { length: 1600, text: 'Long (1200+ words)' },
];

const WriteArticle = () => {
  const { user } = useUser();
  const [selectedLength, setSelectedLength] = useState(ARTICLE_LENGTHS[0]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [content, setContent] = useState('');
  const [provider, setProvider] = useState('');
  const [error, setError] = useState('');

  const onSubmitHandler = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    setLoading(true);
    setError('');
    try {
      const result = await generateArticle({
        topic: input.trim(),
        lengthOption: selectedLength,
      });
      setContent(result.content);
      setProvider(result.provider);
      saveCreation(user?.id, {
        prompt: `Write an article about ${input.trim()} in ${selectedLength.text}.`,
        content: result.content,
        type: 'article',
      });
    } catch {
      setError('Failed to generate article. Please try again.');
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
          <Sparkles className='w-6 text-[#4A7AFF]' />
          <h1 className='text-xl font-semibold'>Article Configuration</h1>
        </div>
        <p className='mt-6 text-sm font-medium'>Article Topic</p>

        <input
          onChange={(e) => setInput(e.target.value)}
          value={input}
          type='text'
          className='w-full p-2 px-3 mt-2 outline-none text-sm rounded-md border border-gray-300'
          placeholder='The future of artificial intelligence is...'
          required
        />

        <p className='mt-4 text-sm font-medium'>Article Length</p>

        <div className='mt-3 flex gap-3 flex-wrap sm:max-w-9/11'>
          {ARTICLE_LENGTHS.map((item, index) => (
            <span
              onClick={() => setSelectedLength(item)}
              className={`text-xs px-4 py-1 border rounded-full cursor-pointer ${
                selectedLength.text === item.text
                  ? 'bg-blue-50 text-blue-700 border-blue-200'
                  : 'text-gray-500 border-gray-300'
              }`}
              key={index}
            >
              {item.text}
            </span>
          ))}
        </div>

        <button
          disabled={loading}
          className='w-full flex justify-center items-center gap-2 bg-gradient-to-r from-[#226BFF] to-[#65ADFF] text-white px-4 py-2 mt-6 text-sm rounded-lg cursor-pointer disabled:opacity-60'
        >
          {loading ? (
            <span className='w-4 h-4 my-0.5 rounded-full border-2 border-t-transparent animate-spin' />
          ) : (
            <Edit className='w-5' />
          )}
          {loading ? 'Generating...' : 'Generate Article'}
        </button>

        {error && <p className='mt-3 text-xs text-red-600'>{error}</p>}
      </form>

      {/* right col */}
      <div className='w-full max-w-lg p-4 bg-white rounded-lg flex flex-col border border-gray-200 min-h-96 max-h-[600px]'>
        <div className='flex items-center justify-between gap-3'>
          <div className='flex items-center gap-3'>
            <Edit className='w-5 h-5 text-[#4A7AFF]' />
            <h1 className='text-xl font-semibold'>Generated Article</h1>
          </div>
          {content && (
            <ResultActions
              textContent={content}
              downloadFilename='article.md'
              provider={provider}
            />
          )}
        </div>

        {!content ? (
          <div className='flex-1 flex justify-center items-center'>
            <div className='text-sm flex flex-col items-center gap-5 text-gray-400 text-center'>
              <Edit className='w-9 h-9' />
              <p>Enter a topic and click &quot;Generate Article&quot; to get started</p>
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

export default WriteArticle;
