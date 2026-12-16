import { RotateCcw, Scissors, Sparkles } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { useUser } from '@clerk/clerk-react';
import { loadImageFile, removeObjectFromImage } from '../services/imageService';
import { saveCreation } from '../services/storageService';
import ResultActions from '../components/ResultActions';

const RemoveObject = () => {
  const { user } = useUser();
  const [input, setInput] = useState(null);
  const [object, setObject] = useState('');
  const [brushSize, setBrushSize] = useState(22);
  const [loading, setLoading] = useState(false);
  const [processedUrl, setProcessedUrl] = useState('');
  const [provider, setProvider] = useState('');
  const [error, setError] = useState('');
  const [previewDims, setPreviewDims] = useState(null);

  const baseCanvasRef = useRef(null);
  const maskCanvasRef = useRef(null);
  const drawingRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    if (!input) {
      setPreviewDims(null);
      return;
    }

    loadImageFile(input)
      .then((img) => {
        if (cancelled) return;
        const maxW = 460;
        const scale = Math.min(1, maxW / img.width);
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        setPreviewDims({ width, height, img });
      })
      .catch(() => {
        if (!cancelled) setError('Could not preview the selected image.');
      });

    return () => {
      cancelled = true;
    };
  }, [input]);

  useEffect(() => {
    if (!previewDims) return;
    const { width, height, img } = previewDims;
    const baseCanvas = baseCanvasRef.current;
    const maskCanvas = maskCanvasRef.current;
    if (!baseCanvas || !maskCanvas) return;

    baseCanvas.width = width;
    baseCanvas.height = height;
    maskCanvas.width = width;
    maskCanvas.height = height;

    const bCtx = baseCanvas.getContext('2d');
    bCtx.clearRect(0, 0, width, height);
    bCtx.drawImage(img, 0, 0, width, height);

    const mCtx = maskCanvas.getContext('2d');
    mCtx.clearRect(0, 0, width, height);
  }, [previewDims]);

  const paintAt = (clientX, clientY) => {
    const maskCanvas = maskCanvasRef.current;
    if (!maskCanvas) return;
    const rect = maskCanvas.getBoundingClientRect();
    const scaleX = maskCanvas.width / rect.width;
    const scaleY = maskCanvas.height / rect.height;
    const x = (clientX - rect.left) * scaleX;
    const y = (clientY - rect.top) * scaleY;

    const ctx = maskCanvas.getContext('2d');
    ctx.fillStyle = 'rgba(239, 68, 68, 0.55)';
    ctx.beginPath();
    ctx.arc(x, y, brushSize / 2, 0, Math.PI * 2);
    ctx.fill();
  };

  const clearMask = () => {
    const maskCanvas = maskCanvasRef.current;
    if (!maskCanvas) return;
    const ctx = maskCanvas.getContext('2d');
    ctx.clearRect(0, 0, maskCanvas.width, maskCanvas.height);
  };

  const onSubmitHandler = async (e) => {
    e.preventDefault();
    if (!input || loading) return;

    setLoading(true);
    setError('');
    try {
      const result = await removeObjectFromImage(input, maskCanvasRef.current, object.trim());
      setProcessedUrl(result.dataUrl);
      setProvider(result.provider || 'local');
      saveCreation(user?.id, {
        prompt: `Remove "${object.trim()}" from ${input.name}`,
        content: result.dataUrl,
        type: 'image',
      });
    } catch {
      setError('Failed to remove object from the image. Please try again.');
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
          <h1 className='text-xl font-semibold'>Object Removal</h1>
        </div>
        <p className='mt-6 text-sm font-medium'>Upload Image</p>

        <input
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              setInput(e.target.files[0]);
              setProcessedUrl('');
              setError('');
            }
          }}
          type='file'
          accept='image/*'
          className='w-full p-2 px-3 mt-2 outline-none text-sm rounded-md border border-gray-300 text-gray-600'
          required
        />

        {previewDims && (
          <div className='mt-4'>
            <div className='flex items-center justify-between text-xs text-gray-600 mb-2'>
              <span>Brush over the object to remove (optional)</span>
              <button
                type='button'
                onClick={clearMask}
                className='flex items-center gap-1 text-blue-600 hover:underline cursor-pointer'
              >
                <RotateCcw className='w-3 h-3' />
                Clear mask
              </button>
            </div>
            <div className='relative inline-block border border-gray-200 rounded-md overflow-hidden select-none'>
              <canvas ref={baseCanvasRef} className='block max-w-full h-auto' />
              <canvas
                ref={maskCanvasRef}
                onMouseDown={(e) => {
                  drawingRef.current = true;
                  paintAt(e.clientX, e.clientY);
                }}
                onMouseMove={(e) => {
                  if (drawingRef.current) paintAt(e.clientX, e.clientY);
                }}
                onMouseUp={() => {
                  drawingRef.current = false;
                }}
                onMouseLeave={() => {
                  drawingRef.current = false;
                }}
                className='absolute inset-0 w-full h-full cursor-crosshair'
              />
            </div>
            <div className='mt-2 flex items-center gap-3 text-xs text-gray-500'>
              <span>Brush size: {brushSize}px</span>
              <input
                type='range'
                min={8}
                max={60}
                value={brushSize}
                onChange={(e) => setBrushSize(Number(e.target.value))}
                className='flex-1 accent-[#417DF6] cursor-pointer'
              />
            </div>
          </div>
        )}

        <p className='mt-6 text-sm font-medium'>Describe object name to remove</p>

        <textarea
          onChange={(e) => setObject(e.target.value)}
          value={object}
          rows={3}
          className='w-full p-2 px-3 mt-2 outline-none text-sm rounded-md border border-gray-300'
          placeholder='e.g., watch or spoon, only single object name'
          required
        />

        <button
          type='submit'
          disabled={loading}
          className='w-full flex justify-center items-center gap-2 bg-gradient-to-r from-[#417DF6] to-[#8E37EB] text-white px-4 py-2 mt-6 text-sm rounded-lg cursor-pointer disabled:opacity-60'
        >
          {loading ? (
            <span className='w-4 h-4 my-0.5 rounded-full border-2 border-t-transparent animate-spin' />
          ) : (
            <Scissors className='w-5' />
          )}
          {loading ? 'Removing Object...' : 'Remove Object'}
        </button>

        {error && <p className='mt-3 text-xs text-red-600'>{error}</p>}
      </form>

      {/* Right col */}
      <div className='w-full max-w-lg p-4 bg-white rounded-lg flex flex-col border border-gray-200 min-h-96'>
        <div className='flex items-center justify-between gap-3'>
          <div className='flex items-center gap-3'>
            <Scissors className='w-5 h-5 text-[#4A7AFF]' />
            <h1 className='text-xl font-semibold'>Processed Image</h1>
          </div>
          {processedUrl && (
            <ResultActions
              imageUrl={processedUrl}
              downloadFilename='object-removed.png'
              provider={provider}
            />
          )}
        </div>

        {!processedUrl ? (
          <div className='flex-1 flex justify-center items-center'>
            <div className='text-sm flex flex-col items-center gap-5 text-gray-400 text-center'>
              <Scissors className='w-9 h-9' />
              <p>Upload an image, brush over the object, and click &quot;Remove Object&quot;</p>
            </div>
          </div>
        ) : (
          <div className='mt-4'>
            <img
              src={processedUrl}
              alt='Object removed'
              className='w-full rounded-lg border border-gray-100'
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default RemoveObject;
