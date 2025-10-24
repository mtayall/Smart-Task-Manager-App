
import React, { useState, useCallback } from 'react';
import { editImage } from '../services/geminiService';
import { PhotoIcon, SparklesIcon } from './icons';

interface ImageEditorProps {
  initialImage: { base64: string; mimeType: string; } | undefined;
  onImageUpdate: (image: { base64: string; mimeType: string; }) => void;
}

const fileToBase64 = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve((reader.result as string).split(',')[1]);
    reader.onerror = (error) => reject(error);
  });


export const ImageEditor: React.FC<ImageEditorProps> = ({ initialImage, onImageUpdate }) => {
  const [image, setImage] = useState(initialImage);
  const [prompt, setPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 4 * 1024 * 1024) { // 4MB limit for inline data
        setError('حجم الصورة يجب أن يكون أقل من 4 ميجابايت.');
        return;
      }
      setError('');
      const base64 = await fileToBase64(file);
      const newImage = { base64, mimeType: file.type };
      setImage(newImage);
      onImageUpdate(newImage);
    }
  };

  const handleEditImage = useCallback(async () => {
    if (!image || !prompt.trim() || isLoading) return;
    setIsLoading(true);
    setError('');
    const newBase64 = await editImage(image.base64, image.mimeType, prompt);
    setIsLoading(false);
    if (newBase64) {
      const newImage = { base64: newBase64, mimeType: image.mimeType };
      setImage(newImage);
      onImageUpdate(newImage);
      setPrompt('');
    } else {
      setError('فشل في تعديل الصورة. الرجاء المحاولة مرة أخرى.');
    }
  }, [image, prompt, isLoading, onImageUpdate]);

  return (
    <div className="space-y-4 rounded-lg bg-gray-800 p-4">
      <h3 className="text-lg font-bold text-white">محرر الصور الذكي</h3>
      <div className="relative aspect-video w-full rounded-md bg-gray-700 overflow-hidden flex items-center justify-center">
        {image ? (
          <img src={`data:${image.mimeType};base64,${image.base64}`} alt="Task" className="object-contain h-full w-full" />
        ) : (
          <div className="text-center text-gray-400">
            <PhotoIcon className="mx-auto h-12 w-12" />
            <p>ارفع صورة للبدء</p>
          </div>
        )}
      </div>

      <div>
        <label htmlFor="image-upload" className="block text-sm font-medium text-gray-300 mb-2">
          {image ? 'تغيير الصورة' : 'رفع صورة'}
        </label>
        <input
          id="image-upload"
          type="file"
          accept="image/png, image/jpeg, image/webp"
          onChange={handleFileChange}
          className="block w-full text-sm text-gray-400 file:mr-4 file:ml-2 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-600 file:text-white hover:file:bg-blue-700"
        />
      </div>

      {image && (
        <div className="space-y-2">
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="اكتب طلب تعديل (مثال: أضف فلتر قديم)"
            className="w-full bg-gray-700 text-white rounded-md border-gray-600 focus:ring-blue-500 focus:border-blue-500"
            disabled={isLoading}
          />
          <button
            onClick={handleEditImage}
            disabled={!prompt.trim() || isLoading}
            className="w-full flex justify-center items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-white font-semibold shadow-sm hover:bg-blue-700 disabled:bg-gray-500 disabled:cursor-not-allowed transition-colors"
          >
            {isLoading ? (
              <>
                <div className="w-5 h-5 border-2 border-t-transparent border-white rounded-full animate-spin"></div>
                <span>جاري التعديل...</span>
              </>
            ) : (
              <>
                <SparklesIcon className="w-5 h-5" />
                <span>نفذ التعديل</span>
              </>
            )}
          </button>
        </div>
      )}
      {error && <p className="text-red-400 text-sm">{error}</p>}
    </div>
  );
};
