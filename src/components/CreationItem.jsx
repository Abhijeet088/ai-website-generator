import React, { useState } from 'react';
import Markdown from 'react-markdown';
import { Trash2 } from 'lucide-react';
import ResultActions from './ResultActions';

const CreationItem = ({ item, onDelete }) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <div
      onClick={() => setExpanded(!expanded)}
      className='p-4 max-w-5xl text-sm bg-white border border-gray-200 rounded-lg cursor-pointer'
    >
      <div className='flex justify-between items-center gap-4'>
        <div>
          <h2 className='font-medium text-slate-800'>{item.prompt}</h2>
          <p className='text-gray-500 text-xs mt-1'>
            {item.type} - {new Date(item.created_at).toLocaleDateString()}
          </p>
        </div>
        <div className='flex items-center gap-2 shrink-0'>
          <span className='bg-[#EFF6FF] border border-[#BFDBFE] text-[#1E40AF] px-4 py-1 rounded-full text-xs'>
            {item.type}
          </span>
          {onDelete && (
            <button
              type='button'
              title='Delete creation'
              onClick={(e) => {
                e.stopPropagation();
                onDelete(item.id);
              }}
              className='p-1.5 text-gray-400 hover:text-red-500 rounded cursor-pointer'
            >
              <Trash2 className='w-4 h-4' />
            </button>
          )}
        </div>
      </div>

      {expanded && (
        <div onClick={(e) => e.stopPropagation()} className='mt-3 pt-3 border-t border-gray-100'>
          <div className='mb-2 flex justify-end'>
            <ResultActions
              textContent={item.type !== 'image' ? item.content : ''}
              imageUrl={item.type === 'image' ? item.content : ''}
              downloadFilename={item.type === 'image' ? `creation-${item.id}.png` : `creation-${item.id}.md`}
            />
          </div>
          {item.type === 'image' ? (
            <div>
              <img src={item.content} alt={item.prompt} className='w-full max-w-md rounded-md' />
            </div>
          ) : (
            <div className='max-h-96 overflow-y-auto text-sm text-slate-700'>
              <div className='reset-tw'>
                <Markdown>{item.content}</Markdown>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default CreationItem;
