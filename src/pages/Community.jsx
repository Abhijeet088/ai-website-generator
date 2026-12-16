import { useUser } from '@clerk/clerk-react';
import React, { useEffect, useState } from 'react';
import { Heart } from 'lucide-react';
import { getCommunityCreations, toggleCreationLike } from '../services/storageService';

const Community = () => {
  const [creations, setCreations] = useState([]);
  const { user } = useUser();

  useEffect(() => {
    if (user) {
      setCreations(getCommunityCreations());
    }
  }, [user]);

  const handleToggleLike = (creationId) => {
    if (!user?.id) return;
    setCreations(toggleCreationLike(creationId, user.id));
  };

  return (
    <div className='flex-1 h-full flex flex-col gap-4 p-6'>
      <h1 className='text-lg font-semibold text-slate-700'>Community Creations</h1>
      <div className='bg-white h-full w-full rounded-xl overflow-y-scroll p-3'>
        <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3'>
          {creations.map((creation) => {
            const likes = Array.isArray(creation.likes) ? creation.likes : [];
            const isLiked = user?.id ? likes.includes(user.id) : false;

            return (
              <div key={creation.id} className='relative group aspect-square overflow-hidden rounded-lg'>
                <img
                  src={creation.content}
                  alt={creation.prompt}
                  className='w-full h-full object-cover rounded-lg'
                />
                <div className='flex gap-2 items-end justify-end group-hover:justify-between p-3 absolute inset-0 group-hover:bg-gradient-to-b from-transparent to-black/80 text-white rounded-lg transition'>
                  <p className='text-sm hidden group-hover:block line-clamp-3'>
                    {creation.prompt}
                  </p>
                  <button
                    type='button'
                    onClick={() => handleToggleLike(creation.id)}
                    className='flex gap-1 items-center cursor-pointer bg-black/35 px-2 py-1 rounded-full'
                    aria-label='Like creation'
                  >
                    <p className='text-xs'>{likes.length}</p>
                    <Heart
                      className={`min-w-5 h-5 hover:scale-110 transition ${
                        isLiked ? 'fill-red-500 text-red-600' : 'text-white'
                      }`}
                    />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default Community;
