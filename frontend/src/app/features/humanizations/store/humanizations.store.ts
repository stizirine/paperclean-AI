import { computed, inject } from '@angular/core';
import { HumanizationsService } from '@features/humanizations/services/humanizations.service';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { addEntity, setEntities, updateEntity, withEntities } from '@ngrx/signals/entities';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { tapResponse } from '@shared/utils/rxjs';
import { pipe, switchMap } from 'rxjs';
import { HumanizationItem, HumanizationsState, initialHumanizationsState } from './humanizations.state';

type QueryParams = Record<string, string | number | boolean | undefined | null>;

export const HumanizationsStore = signalStore(
  { providedIn: 'root' },
  withState(initialHumanizationsState),
  withEntities<HumanizationItem>(),
  withComputed((store) => ({
    humanizationsList: computed(() => store.entities()),
    favoriteHumanizations: computed(() => {
      return store.entities().filter((item) => item.isFavorite);
    }),
    humanizationsLoading: computed(() => store.loading()),
  })),
  withMethods((store, humanizationsService = inject(HumanizationsService)) => ({
    setHumanizations(items: HumanizationItem[], meta?: Partial<HumanizationsState>) {
      patchState(store, {
        ...setEntities(items),
        ...meta,
      });
    },
    addHumanization(humanization: HumanizationItem) {
      patchState(store, addEntity(humanization));
    },
    toggleHumanizationFavorite(id: string) {
      const current = store.entities().find((item) => item.id === id);
      if (!current) return;
      patchState(store, updateEntity({ id, changes: { isFavorite: !current.isFavorite } }));
    },
    reset() {
      patchState(store, initialHumanizationsState);
    },
    loadHumanizations: rxMethod<{ params?: QueryParams }>(
      pipe(
        switchMap(({ params }) => {
          patchState(store, { loading: true, error: null });

          return humanizationsService.list(params).pipe(
            tapResponse({
              next: (items: HumanizationItem[]) => {
                patchState(store, {
                  ...setEntities(items),
                  loading: false,
                  error: null,
                });
              },
              error: (err: unknown) => {
                const message =
                  (err as { error?: { detail?: string }; message?: string })?.error?.detail ??
                  (err as { message?: string })?.message ??
                  null;
                patchState(store, {
                  loading: false,
                  error: message,
                });
              },
            })
          );
        })
      )
    ),
  }))
);
