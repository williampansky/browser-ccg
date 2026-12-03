import { configureStore } from '@reduxjs/toolkit';
import {
  addressBarSizeSlice,
  collectionSlice,
  decksSlice,
} from './features';

export const store = configureStore({
  reducer: {
    addressBarSize: addressBarSizeSlice,
    collection: collectionSlice,
    decks: decksSlice,
  },
});

// Infer the `RootState` and `AppDispatch` types from the store itself
export type RootState = ReturnType<typeof store.getState>;

// Inferred type: {posts: PostsState, comments: CommentsState, users:
// UsersState}
export type AppDispatch = typeof store.dispatch;
