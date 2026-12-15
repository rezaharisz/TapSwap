import { useCallback, useRef, useState } from 'react';
import { useDispatch } from 'react-redux';
import { finishOnboarding } from '../../redux/OnboardingReducer';

export const useOnboardingScreen = pageCount => {
  const dispatch = useDispatch();
  const listRef = useRef(null);
  const [index, setIndex] = useState(0);
  const [pageWidth, setPageWidth] = useState(0);

  const isFirst = index === 0;
  const isLast = index === pageCount - 1;

  const goTo = useCallback(
    next => {
      const target = Math.max(0, Math.min(pageCount - 1, next));
      listRef.current?.scrollToIndex({ index: target, animated: true });
      setIndex(target);
    },
    [pageCount],
  );

  const onFinish = useCallback(() => dispatch(finishOnboarding()), [dispatch]);
  const onNext = useCallback(() => (isLast ? onFinish() : goTo(index + 1)), [isLast, onFinish, goTo, index]);
  const onBack = useCallback(() => goTo(index - 1), [goTo, index]);

  const onLayout = useCallback(e => setPageWidth(e.nativeEvent.layout.width), []);
  const onScrollEnd = useCallback(
    e => {
      if (pageWidth) setIndex(Math.round(e.nativeEvent.contentOffset.x / pageWidth));
    },
    [pageWidth],
  );

  return { listRef, index, pageWidth, isFirst, isLast, onNext, onBack, onFinish, onLayout, onScrollEnd };
};
