import { useState } from 'react';
import { Camera, X } from 'lucide-react';

export function AttachmentUpload({
  onFilesChange,
  maxFiles = 5,
}: {
  onFilesChange: (f: File[]) => void;
  maxFiles?: number;
}) {
  const [files, setFiles] = useState<File[]>([]);

  const add = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = [...files, ...Array.from(e.target.files ?? [])].slice(0, maxFiles);
    setFiles(next);
    onFilesChange(next);
    e.target.value = '';
  };

  const remove = (i: number) => {
    const next = files.filter((_, idx) => idx !== i);
    setFiles(next);
    onFilesChange(next);
  };

  return (
    <div>
      <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-3">
        Фото ({files.length}/{maxFiles})
      </label>
      <div className="flex gap-3 flex-wrap">
        {files.map((f, i) => (
          <div key={i} className="relative w-20 h-20 rounded-[14px] overflow-hidden border border-white/10">
            <img src={URL.createObjectURL(f)} alt="" className="w-full h-full object-cover" />
            <button
              type="button"
              onClick={() => remove(i)}
              className="absolute top-1 right-1 w-5 h-5 bg-black/60 rounded-full flex items-center justify-center text-white"
            >
              <X size={10} />
            </button>
          </div>
        ))}
        {files.length < maxFiles && (
          <label className="w-20 h-20 rounded-[14px] border-2 border-dashed border-white/10 bg-[#121214] flex flex-col items-center justify-center cursor-pointer hover:bg-[#1a1a1c] gap-1">
            <Camera size={20} className="text-gray-500" />
            <span className="text-[10px] text-gray-600">Добавить</span>
            <input type="file" accept="image/*" multiple className="hidden" onChange={add} />
          </label>
        )}
      </div>
    </div>
  );
}
