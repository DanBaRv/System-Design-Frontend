import { createSlice, createAsyncThunk, type PayloadAction } from '@reduxjs/toolkit';
import axios from 'axios';
import { API_URL } from '../target_config';

export interface ChannelDto {
  id: number;
  name: string;
  subscribersCount: number | null;
  averageReach: number | null;
  description: string | null;
  shortDescEn?: string | null;
  coverUrl?: string | null;
}

interface ChannelsState {
  channels: ChannelDto[];
  minSubscribers: string;
  selectedChannel: ChannelDto | null;
  // Кэш текстовых эмбеддингов: ключ = `${id}:${shortDescEn}`
  textEmbeddings: Record<string, number[]>;
  imageEmbedding: number[] | null;
  threshold: number;
  topK: number;
  loading: boolean;
  aiLoading: boolean;
  aiProgress: number;
  error: string | null;
}

const initialState: ChannelsState = {
  channels: [],
  minSubscribers: '',
  selectedChannel: null,
  textEmbeddings: {},
  imageEmbedding: null,
  threshold: 0.21, // Подобрано для CLIP ViT-B/32 (диапазон 0.05..0.9)
  topK: 3,         // Показываем Top-3 наиболее похожих
  loading: false,
  aiLoading: false,
  aiProgress: 0,
  error: null,
};

export const fetchChannels = createAsyncThunk(
  'channels/fetchChannels',
  async (_, { getState, rejectWithValue }) => {
    const { channels } = getState() as { channels: ChannelsState };
    try {
      const res = await axios.get(`${API_URL}/api/channels`, {
        params: {
          minSubscribers: channels.minSubscribers || undefined,
          limit: 20,
        },
      });
      return res.data.catalogChannels as ChannelDto[];
    } catch (e: any) {
      return rejectWithValue(e?.message || 'Ошибка подключения к API');
    }
  },
);

const channelsSlice = createSlice({
  name: 'channels',
  initialState,
  reducers: {
    setMinSubscribers(state, action: PayloadAction<string>) {
      state.minSubscribers = action.payload;
    },
    setSelectedChannel(state, action: PayloadAction<ChannelDto | null>) {
      state.selectedChannel = action.payload;
    },
    setThreshold(state, action: PayloadAction<number>) {
      state.threshold = action.payload;
    },
    setTopK(state, action: PayloadAction<number>) {
      state.topK = action.payload;
    },
    setAiLoading(state, action: PayloadAction<boolean>) {
      state.aiLoading = action.payload;
    },
    setAiProgress(state, action: PayloadAction<number>) {
      state.aiProgress = action.payload;
    },
    saveEmbeddingsResult(
      state,
      action: PayloadAction<{ newTextEmbeddings: Record<string, number[]>; imageEmbedding: number[] }>,
    ) {
      state.textEmbeddings = {
        ...state.textEmbeddings,
        ...action.payload.newTextEmbeddings,
      };
      state.imageEmbedding = action.payload.imageEmbedding;
      state.aiLoading = false;
    },
    resetAiSearch(state) {
      state.imageEmbedding = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchChannels.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchChannels.fulfilled, (state, action) => {
        state.loading = false;
        state.channels = action.payload;
      })
      .addCase(fetchChannels.rejected, (state, action: any) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const {
  setMinSubscribers,
  setSelectedChannel,
  setThreshold,
  setTopK,
  setAiLoading,
  setAiProgress,
  saveEmbeddingsResult,
  resetAiSearch,
} = channelsSlice.actions;

export default channelsSlice.reducer;