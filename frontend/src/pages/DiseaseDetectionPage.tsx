import React, { useState } from 'react';
import { Camera, Microscope, Upload } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { Card, ErrorBanner, InfoBanner, ProvenanceBadge } from '../components/ui';

interface DiseaseResponse {
  isLiveVisionModel: boolean;
  modelUsed: string;
  status: string;
  notice?: string;
  diagnosis: {
    diseaseName: string;
    confidenceLabel: string;
    severity: string;
    symptomsExplained: string[];
    recommendedTreatments: string[];
    preventiveMeasures: string[];
  };
}

export const DiseaseDetectionPage: React.FC = () => {
  const [imagePreview, setImagePreview] = useState<string>('');
  const [cropName, setCropName] = useState('');
  const [symptomsNotes, setSymptomsNotes] = useState('');
  const [result, setResult] = useState<DiseaseResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) {
      setError('Image must be smaller than 6 MB.');
      return;
    }
    setError('');
    const reader = new FileReader();
    reader.onload = () => setImagePreview(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imagePreview) {
      setError('Please upload or capture a plant leaf image first.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<DiseaseResponse>('/disease/analyze', {
        method: 'POST',
        body: JSON.stringify({
          imageBase64: imagePreview,
          cropName: cropName || undefined,
          symptomsNotes: symptomsNotes || undefined,
        }),
      });
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Analysis failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Plant Disease Detection</h1>
          <p className="text-sm text-slate-500">
            Upload or capture crop leaf photos for Ollama Cloud vision diagnosis and treatment advice.
          </p>
        </div>
        <ProvenanceBadge
          type={result?.isLiveVisionModel ? 'live' : 'fallback'}
          label={result ? result.modelUsed : 'Ollama llama3.2-vision'}
        />
      </div>

      {error && <ErrorBanner message={error} />}

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <form onSubmit={handleAnalyze} className="space-y-4">
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-emerald-200 bg-emerald-50/40 p-6 text-center hover:bg-emerald-50">
              {imagePreview ? (
                <img
                  src={imagePreview}
                  alt="Uploaded leaf"
                  className="max-h-56 rounded-xl object-contain"
                />
              ) : (
                <>
                  <Upload className="h-8 w-8 text-emerald-600" />
                  <p className="mt-2 text-sm font-semibold text-slate-800">
                    Click to upload or capture leaf image
                  </p>
                  <p className="text-xs text-slate-500">JPG, PNG, WEBP up to 6 MB</p>
                </>
              )}
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={(e) => handleFile(e.target.files?.[0])}
                className="hidden"
              />
            </label>

            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Camera className="h-4 w-4 text-emerald-600" /> Supports mobile camera capture directly
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Crop Name (Optional)
              </label>
              <input
                type="text"
                value={cropName}
                onChange={(e) => setCropName(e.target.value)}
                placeholder="e.g., Tomato, Wheat, Cotton"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Visible Symptoms / Notes
              </label>
              <textarea
                rows={3}
                value={symptomsNotes}
                onChange={(e) => setSymptomsNotes(e.target.value)}
                placeholder="Yellow spots, curling leaves, white powder on underside..."
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              {loading ? 'Analyzing Plant Image...' : 'Analyze Disease & Recommend Treatment'}
            </button>
          </form>
        </Card>

        <div className="lg:col-span-7">
          {result ? (
            <Card className="space-y-4">
              {result.notice && <InfoBanner message={result.notice} />}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xl font-extrabold text-slate-900">
                  {result.diagnosis.diseaseName}
                </h2>
                <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
                  Severity: {result.diagnosis.severity}
                </span>
              </div>
              <p className="text-xs font-medium text-slate-500">
                Confidence: {result.diagnosis.confidenceLabel} • Engine: {result.modelUsed}
              </p>

              <div>
                <h3 className="text-sm font-bold text-slate-800">Symptoms Explained</h3>
                <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm text-slate-600">
                  {result.diagnosis.symptomsExplained.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="text-sm font-bold text-emerald-800">Recommended Treatments</h3>
                <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm text-slate-700">
                  {result.diagnosis.recommendedTreatments.map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="text-sm font-bold text-slate-800">Preventive Measures</h3>
                <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm text-slate-600">
                  {result.diagnosis.preventiveMeasures.map((p, i) => (
                    <li key={i}>{p}</li>
                  ))}
                </ul>
              </div>
            </Card>
          ) : (
            <Card className="flex h-full min-h-[320px] flex-col items-center justify-center text-center">
              <Microscope className="h-10 w-10 text-emerald-500" />
              <p className="mt-3 text-base font-bold text-slate-800">Upload a Clear Leaf Photo</p>
              <p className="mt-1 max-w-sm text-sm text-slate-500">
                Take a daylight photo of affected leaves. If Ollama Cloud Vision is configured, llama3.2-vision diagnoses the image; otherwise an honest agronomic checklist is shown.
              </p>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};
