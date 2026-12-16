import { Eraser, Sparkles } from 'lucide-react';
import React, { useState } from 'react';
import { useUser } from '@clerk/clerk-react';
import { removeBackgroundFromImage } from '../services/imageService';
import { saveCreation } from '../services/storageService';
import ResultActions from '../components/ResultActions';

const CHECKERBOARD_STYLE = {
  backgroundImage:
    'linear-gradient(45deg, #e5e7eb 25%, transparent 25%), linear-gradient(-45deg, #e5e7eb 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e5e7eb 75%), linear-gradient(-45deg, transparent 75%, #e5e7eb 75%)',
  backgroundSize: '16px 16px',
  backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
};

const RemoveBackground = () => {
  const { user } = useUser();
  const [input, setInput] = useState(null);
  const [tolerance, setTolerance] = useState(42);
  const [loading, setLoading] = useState(false);
  const [processedUrl, setProcessedUrl] = useState('');
  const [provider, setProvider] = useState('');
  const [error, setError] = useState('');

  const onSubmitHandler = async (e) => {
    e.preventDefault();
    if (!input || loading) return;

    setLoading(true);
    setError('');
    try {
      const result = await removeBackgroundFromImage(input, tolerance);
      setProcessedUrl(result.dataUrl);
      setProvider(result.provider || 'local');
      saveCreation(user?.id, {
        prompt: `Remove background from ${input.name}`,
        content: result.dataUrl,
        type: 'image',
      });
    } catch {
      setError('Could not process that image. Please try another file.');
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
          <Sparkles className='w-6 text-[#FF4938]' />
          <h1 className='text-xl font-semibold'>Background Removal</h1>
        </div>
        <p className='mt-6 text-sm font-medium'>Upload Image</p>

        <input
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              setInput(file);
              setProcessedUrl('');
              setError('');
            }
          }}
          type='file'
          accept='image/*'
          className='w-full p-2 px-3 mt-2 outline-none text-sm rounded-md border border-gray-300 text-gray-600'
          required
        />

        <p className='text-xs text-gray-500 font-light mt-1'>
          Supports JPG, PNG, and WebP formats. Works best on images with uniform backgrounds.
        </p>

        <div className='mt-5'>
          <div className='flex justify-between text-xs text-gray-600 mb-1'>
            <span>Edge Sensitivity</span>
            <span>{tolerance}</span>
          </div>
          <input
            type='range'
            min={15}
            max={90}
            value={tolerance}
            onChange={(e) => setTolerance(Number(e.target.value))}
            className='w-full accent-[#FF4938] cursor-pointer'
          />
        </div>

        <button
          type='submit'
          disabled={loading}
          className='w-full flex justify-center items-center gap-2 bg-gradient-to-r from-[#F6AB41] to-[#FF4938] text-white px-4 py-2 mt-6 text-sm rounded-lg cursor-pointer disabled:opacity-60'
        >
          {loading ? (
            <span className='w-4 h-4 my-0.5 rounded-full border-2 border-t-transparent animate-spin' />
          ) : (
            <Eraser className='w-5' />
          )}
          {loading ? 'Processing...' : 'Remove Background'}
        </button>

        {error && <p className='mt-3 text-xs text-red-600'>{error}</p>}
      </form>

      {/* Right col */}
      <div className='w-full max-w-lg p-4 bg-white rounded-lg flex flex-col border border-gray-200 min-h-96'>
        <div className='flex items-center justify-between gap-3'>
          <div className='flex items-center gap-3'>
            <Eraser className='w-5 h-5 text-[#FF4938]' />
            <h1 className='text-xl font-semibold'>Processed Image</h1>
          </div>
          {processedUrl && (
            <ResultActions
              imageUrl={processedUrl}
              downloadFilename='background-removed.png'
              provider={provider}
            />
          )}
        </div>

        {!processedUrl ? (
          <div className='flex-1 flex justify-center items-center'>
            <div className='text-sm flex flex-col items-center gap-5 text-gray-400 text-center'>
              <Eraser className='w-9 h-9' />
              <p>Upload an image and click &quot;Remove Background&quot; to get started.</p>
            </div>
          </div>
        ) : (
          <div
            className='mt-4 rounded-lg border border-gray-200 overflow-hidden flex items-center justify-center p-2'
            style={CHECKERBOARD_STYLE}
          >
            <img src={processedUrl} alt='Background removed' className='max-h-96 object-contain' />
          </div>
        )}
      </div>
    </div>
  );
};

export default RemoveBackground;
