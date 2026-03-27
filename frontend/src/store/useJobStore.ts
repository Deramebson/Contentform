import { create } from 'zustand';
import { Draft, PlatformContent } from '../services/api';

type JobStatus =
  | 'idle'
  | 'pending'
  | 'extracting_url'
  | 'generating_drafts'
  | 'drafts_ready'
  | 'draft_selected'
  | 'adapting'
  | 'ready_to_publish'
  | 'scheduled'
  | 'published'
  | 'failed';

interface JobStore {
  jobId: string | null;
  status: JobStatus;
  inputType: 'idea' | 'url';
  drafts: Draft[];
  selectedDraftId: string | null;
  platformContent: PlatformContent | null;
  error: string | null;

  setJobId: (id: string) => void;
  setStatus: (s: JobStatus) => void;
  setInputType: (t: 'idea' | 'url') => void;
  setDrafts: (d: Draft[]) => void;
  setSelectedDraftId: (id: string) => void;
  setPlatformContent: (c: PlatformContent) => void;
  setError: (e: string | null) => void;
  reset: () => void;
}

const initialState = {
  jobId: null,
  status: 'idle' as JobStatus,
  inputType: 'idea' as const,
  drafts: [],
  selectedDraftId: null,
  platformContent: null,
  error: null,
};

export const useJobStore = create<JobStore>((set) => ({
  ...initialState,
  setJobId:           (jobId)          => set({ jobId }),
  setStatus:          (status)         => set({ status }),
  setInputType:       (inputType)      => set({ inputType }),
  setDrafts:          (drafts)         => set({ drafts }),
  setSelectedDraftId: (selectedDraftId)=> set({ selectedDraftId }),
  setPlatformContent: (platformContent)=> set({ platformContent }),
  setError:           (error)          => set({ error }),
  reset:              ()               => set(initialState),
}));
