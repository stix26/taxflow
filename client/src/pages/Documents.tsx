import { useEffect, useState, useRef } from 'react';
import { documentApi, type DocumentInfo } from '../utils/api';

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

function formatDate(dateStr: string | undefined | null): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

function getFileIcon(mimeType: string): string {
  if (mimeType === 'application/pdf') return '📄';
  if (mimeType.startsWith('image/')) return '🖼️';
  if (mimeType.includes('spreadsheet') || mimeType.includes('excel') || mimeType === 'text/csv') return '📊';
  if (mimeType.includes('word') || mimeType.includes('document')) return '📝';
  return '📁';
}

function getFileColor(mimeType: string): string {
  if (mimeType === 'application/pdf') return 'from-red-500 to-red-400';
  if (mimeType.startsWith('image/')) return 'from-purple-500 to-purple-400';
  if (mimeType.includes('spreadsheet') || mimeType.includes('excel') || mimeType === 'text/csv') return 'from-green-500 to-green-400';
  if (mimeType.includes('word') || mimeType.includes('document')) return 'from-blue-500 to-blue-400';
  return 'from-gray-500 to-gray-400';
}

export default function Documents() {
  const [documents, setDocuments] = useState<DocumentInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [uploadSuccess, setUploadSuccess] = useState('');
  const [description, setDescription] = useState('');
  const [deleting, setDeleting] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadDocuments();
  }, []);

  const loadDocuments = async () => {
    try {
      setError('');
      const res = await documentApi.list();
      setDocuments(res.documents);
    } catch (err: any) {
      setError(err.message || 'Failed to load documents');
    } finally {
      setLoading(false);
    }
  };

  const handleFile = async (file: File) => {
    const maxSize = 10 * 1024 * 1024;
    if (file.size > maxSize) {
      setUploadError('File is too large. Maximum size is 10MB.');
      return;
    }

    const allowedTypes = [
      'application/pdf',
      'image/jpeg', 'image/png', 'image/tiff',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'text/csv',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    ];

    if (!allowedTypes.includes(file.type)) {
      setUploadError('Invalid file type. Allowed: PDF, images, Word docs, CSV, Excel files.');
      return;
    }

    setUploading(true);
    setUploadError('');
    setUploadSuccess('');

    try {
      const res = await documentApi.upload(file, description);
      setUploadSuccess(`"${(res.document as any).file_name || res.document.fileName}" uploaded successfully`);
      setDescription('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      await loadDocuments();
    } catch (err: any) {
      setUploadError(err.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await handleFile(file);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    await handleFile(file);
  };

  const handleDelete = async (doc: any) => {
    const docName = doc.file_name || doc.fileName || 'Unknown';
    if (!window.confirm(`Delete "${docName}"? This action cannot be undone.`)) return;
    setDeleting(doc.id);
    try {
      await documentApi.delete(doc.id);
      setDocuments((prev) => prev.filter((d) => d.id !== doc.id));
    } catch (err: any) {
      setError(err.message || 'Failed to delete document');
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-700 via-blue-600 to-indigo-900 shadow-xl shadow-blue-500/10">
        <img
          src="https://images.unsplash.com/photo-1450101499163-c8848c66ca85?w=1600&q=85"
          alt=""
          className="absolute inset-0 w-full h-full object-cover opacity-15"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-blue-900/60 via-transparent to-indigo-900/40" />
        <div className="relative px-8 py-12 sm:px-12 sm:py-16">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-14 h-14 rounded-2xl bg-white/10 backdrop-blur-sm flex items-center justify-center border border-white/10">
              <span className="text-3xl">📄</span>
            </div>
            <div>
              <h1 className="text-2xl sm:text-4xl font-bold text-white tracking-tight">Tax Documents</h1>
              <p className="text-white/60 text-sm sm:text-base mt-1">
                Upload, store, and manage your tax-related documents securely
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 mt-6">
            <span className="px-3 py-1.5 rounded-full bg-white/10 backdrop-blur-sm text-white text-xs font-medium border border-white/10">
              🔒 Secure Storage
            </span>
            <span className="px-3 py-1.5 rounded-full bg-white/10 backdrop-blur-sm text-white text-xs font-medium border border-white/10">
              📑 PDF, Images, Spreadsheets
            </span>
            <span className="px-3 py-1.5 rounded-full bg-white/10 backdrop-blur-sm text-white text-xs font-medium border border-white/10">
              📦 {documents.length} {documents.length === 1 ? 'file' : 'files'}
            </span>
          </div>
        </div>
        <div className="absolute -top-20 -right-20 w-72 h-72 bg-blue-400/20 rounded-full blur-3xl" />
        <div className="absolute -bottom-20 -left-20 w-64 h-64 bg-indigo-400/20 rounded-full blur-3xl" />
      </div>

      {/* Error */}
      {error && (
        <div className="alert-error flex items-center justify-between animate-fade-in">
          <span>{error}</span>
          <button onClick={() => setError('')} className="text-red-700/80 hover:text-red-700">✕</button>
        </div>
      )}

      {/* Upload Section */}
      <div className="card overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white">
          <h2 className="text-base font-semibold text-gray-900 flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-primary-50 to-primary-100 flex items-center justify-center">
              <span className="text-xs">⬆️</span>
            </div>
            Upload Document
          </h2>
        </div>
        <div className="p-6 space-y-4">
          <div
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            className={`relative border-2 border-dashed rounded-xl p-10 text-center transition-all duration-200 ${
              uploading
                ? 'border-primary-400 bg-primary-50/50'
                : dragOver
                  ? 'border-primary-400 bg-primary-50 scale-[1.01]'
                  : 'border-gray-300 hover:border-primary-400 hover:bg-gray-50/50'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,.tiff,.tif,.doc,.docx,.csv,.xls,.xlsx"
              onChange={handleFileChange}
              className="hidden"
              id="file-upload"
              disabled={uploading}
            />
            <label htmlFor="file-upload" className="cursor-pointer">
              {uploading ? (
                <div className="flex flex-col items-center space-y-4">
                  <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
                  <p className="text-primary-600 font-semibold">Uploading...</p>
                  <p className="text-primary-400 text-sm">Please wait while your file is being processed</p>
                </div>
              ) : (
                <div className="flex flex-col items-center space-y-4">
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary-50 to-primary-100 flex items-center justify-center animate-float">
                    <span className="text-3xl">📤</span>
                  </div>
                  <div>
                    <p className="text-gray-700 font-semibold text-lg">
                      {dragOver ? 'Drop your file here' : 'Click to upload or drag and drop'}
                    </p>
                    <p className="text-gray-400 text-sm mt-1">
                      PDF, Images (JPEG/PNG/TIFF), Word Documents, CSV, Excel (max 10MB)
                    </p>
                  </div>
                </div>
              )}
            </label>
          </div>

          <div>
            <label htmlFor="description" className="label">Description (optional)</label>
            <input
              id="description"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value.slice(0, 500))}
              placeholder="e.g., 2025 W-2, Receipt for deduction..."
              className="input"
              maxLength={500}
              disabled={uploading}
            />
          </div>

          {uploadError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700 animate-fade-in flex items-center gap-2">
              <span>⚠️</span> {uploadError}
            </div>
          )}
          {uploadSuccess && (
            <div className="p-3 bg-green-50 border border-green-200 rounded-lg text-sm text-green-700 animate-fade-in flex items-center gap-2">
              <span>✅</span> {uploadSuccess}
            </div>
          )}
        </div>
      </div>

      {/* Documents List */}
      <div className="card overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white flex items-center justify-between">
          <h2 className="text-base font-semibold text-gray-900 flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-primary-50 to-primary-100 flex items-center justify-center">
              <span className="text-xs">📋</span>
            </div>
            Your Documents
            {documents.length > 0 && (
              <span className="badge-blue text-[11px] font-normal">{documents.length}</span>
            )}
          </h2>
          <button
            onClick={loadDocuments}
            disabled={loading}
            className="btn-secondary btn-sm"
          >
            <span className={loading ? 'animate-spin' : ''}>🔄</span>
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="p-8 space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="flex items-center gap-4 animate-pulse">
                <div className="w-10 h-10 skeleton" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-48 skeleton" />
                  <div className="h-3 w-24 skeleton" />
                </div>
                <div className="h-4 w-16 skeleton" />
                <div className="h-4 w-24 skeleton" />
              </div>
            ))}
          </div>
        ) : documents.length === 0 ? (
          <div className="text-center py-16 stagger-children">
            <div className="w-24 h-24 bg-gradient-to-br from-gray-50 to-gray-100 rounded-3xl flex items-center justify-center mx-auto mb-5 border border-gray-200">
              <span className="text-5xl">📂</span>
            </div>
            <h3 className="text-xl font-semibold text-gray-700 mb-2">No documents yet</h3>
            <p className="text-gray-400 text-sm max-w-md mx-auto leading-relaxed">
              Upload your tax documents above to get started. We support PDFs, images, spreadsheets, and more.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th className="w-12" />
                  <th>Name</th>
                  <th className="text-right">Size</th>
                  <th className="text-left">Date</th>
                  <th className="text-right w-24">Actions</th>
                </tr>
              </thead>
              <tbody>
                {documents.map((doc: any, i) => {
                  const fName = doc.file_name || doc.fileName || 'Unknown';
                  const fSize = doc.file_size ?? doc.fileSize ?? 0;
                  const fMime = doc.mime_type || doc.mimeType || '';
                  const fUploaded = doc.uploaded_at || doc.uploadedAt;
                  return (
                  <tr key={doc.id} style={{ animationDelay: `${i * 0.05}s` }} className="animate-fade-in">
                    <td className="text-center">
                      <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${getFileColor(fMime)} flex items-center justify-center shadow-sm`}>
                        <span className="text-lg">{getFileIcon(fMime)}</span>
                      </div>
                    </td>
                    <td>
                      <div className="font-medium text-gray-900 truncate max-w-xs">{fName}</div>
                      {doc.description && (
                        <div className="text-xs text-gray-400 mt-0.5 truncate max-w-xs">{doc.description}</div>
                      )}
                    </td>
                    <td className="text-right text-gray-600 tabular-nums">{formatFileSize(fSize)}</td>
                    <td className="text-gray-500 whitespace-nowrap text-sm">{formatDate(fUploaded)}</td>
                    <td className="text-right">
                      <div className="flex justify-end gap-1">
                        <button
                          onClick={() => documentApi.download(doc.id, fName).catch((err) => setError(err.message))}
                          className="p-2 rounded-lg text-gray-400 hover:text-primary-600 hover:bg-primary-50 transition-all"
                          title="Download"
                        >
                          ⬇️
                        </button>
                        <button
                          onClick={() => handleDelete(doc)}
                          disabled={deleting === doc.id}
                          className="p-2 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-all disabled:opacity-50"
                          title="Delete"
                        >
                          🗑️
                        </button>
                      </div>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
