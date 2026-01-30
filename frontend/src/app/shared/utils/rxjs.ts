import { EMPTY, catchError, finalize, Observable, tap } from 'rxjs';

type TapResponseObserver<T> = {
  next?: (value: T) => void;
  error?: (error: unknown) => void;
  finalize?: () => void;
};

export const tapResponse =
  <T>({ next, error, finalize: finalizeCallback }: TapResponseObserver<T>) =>
  (source: Observable<T>): Observable<T> =>
    source.pipe(
      tap((value) => next?.(value)),
      catchError((err: unknown) => {
        error?.(err);
        return EMPTY;
      }),
      finalize(() => finalizeCallback?.())
    );
