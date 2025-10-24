
export interface Task {
  id: string;
  title: string;
  description: string;
  completed: boolean;
  image?: {
    base64: string;
    mimeType: string;
  };
  createdAt: number;
}

export interface ChatMessage {
  role: 'user' | 'model';
  parts: { text: string }[];
  sources?: GroundingSource[];
}

export interface GroundingSource {
    uri: string;
    title: string;
}
