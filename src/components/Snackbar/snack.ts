'use client';

import {
  ISnack,
  SnackbarPosition,
  SnackbarProps,
  SnackGlobalConfig,
  VoidFunction,
} from './Snackbar.types';
import { canUseDocElement, generateId } from '../../shared/utilities';
import { InfoBarType } from '../InfoBar';

let elementToFocus: HTMLElement | null = null;
let activeSnacksCount: number = 0;

const DEFAULT_POSITION: SnackbarPosition = 'top-center';
const DEFAULT_DURATION: number = 3000;

export const SNACK_GLOBAL_CONFIG_KEY: string = '__OCTUPLE_SNACK_CONFIG__';

const getGlobalDuration = (
  type: SnackbarProps['type'],
  ignore?: boolean
): number | undefined => {
  if (ignore) {
    return undefined;
  }
  const config: SnackGlobalConfig | undefined = (globalThis as any)[
    SNACK_GLOBAL_CONFIG_KEY
  ];
  const duration = config?.durations?.[type ?? InfoBarType.neutral];
  return typeof duration === 'number' && duration >= 0 ? duration : undefined;
};

export const SNACK_EVENTS: Record<string, string> = {
  SERVE: 'serveSnack',
  EAT: 'eatSnack',
};

export const serve = (props: SnackbarProps): VoidFunction => {
  const { ignoreGlobalDuration, ...snackProps } = props;
  const id = props.id ?? generateId();
  const globalDuration = getGlobalDuration(props.type, ignoreGlobalDuration);
  const persistent = globalDuration === 0;
  const closable = props.closable || persistent;
  const duration = Math.max(
    props.duration || DEFAULT_DURATION,
    globalDuration ?? 0
  );
  const serveSnackEvent = new CustomEvent<SnackbarProps>(SNACK_EVENTS.SERVE, {
    bubbles: true,
    cancelable: true,
    detail: {
      position: DEFAULT_POSITION,
      ...snackProps,
      closable,
      id,
    },
  });
  if (canUseDocElement()) {
    document.dispatchEvent(serveSnackEvent);
  }

  // Only store the element to focus if this is the first snack
  if (activeSnacksCount === 0) {
    if (props.lastFocusableElement) {
      elementToFocus = props.lastFocusableElement;
    } else {
      elementToFocus = document.activeElement as HTMLElement;
    }
  }

  activeSnacksCount++;

  if (!persistent && (!closable || props.actionButtonProps)) {
    setTimeout(() => {
      eat(id);
    }, duration);
  }
  const closeSnack = () => eat(id);
  return closeSnack;
};

export const eat = (snackId: string): void => {
  const removeSnackEvent = new CustomEvent<string>(SNACK_EVENTS.EAT, {
    bubbles: true,
    cancelable: false,
    detail: snackId,
  });
  if (canUseDocElement()) {
    document.dispatchEvent(removeSnackEvent);
  }

  activeSnacksCount--;
  // Only return focus when all snacks are closed
  if (activeSnacksCount === 0 && elementToFocus) {
    elementToFocus.focus();
  }
};

export const serveNeutral = (props: SnackbarProps) =>
  serve({
    ...props,
    type: InfoBarType.neutral,
  });

export const servePositive = (props: SnackbarProps) =>
  serve({
    ...props,
    type: InfoBarType.positive,
  });

export const serveWarning = (props: SnackbarProps) =>
  serve({
    ...props,
    type: InfoBarType.warning,
  });

export const serveDisruptive = (props: SnackbarProps) =>
  serve({
    ...props,
    type: InfoBarType.disruptive,
  });

export const snack: ISnack = {
  serve,
  serveNeutral,
  servePositive,
  serveWarning,
  serveDisruptive,
};
