import React from 'react';
import { InfoBarsProps, InfoBarType } from '../InfoBar';

export type SnackbarPosition =
  | 'top-center'
  | 'top-left'
  | 'top-right'
  | 'bottom-center'
  | 'bottom-left'
  | 'bottom-right';

export type SnackbarType = InfoBarType;

type Locale = {
  /**
   * The Snackbar locale.
   */
  locale: string;
  /**
   * The Snackbar `Close notification` Button aria label string.
   */
  closeButtonAriaLabelText?: string;
  /**
   * The Snackbar `Notifications` region aria label string.
   */
  notificationsRegionAriaLabelText?: string;
};

export type SnackbarLocale = {
  lang: Locale;
};

export interface SnackbarProps extends Omit<InfoBarsProps, 'onClick'> {
  /**
   * Content of the snackbar
   */
  content: React.ReactNode;
  /**
   * Duration for which the snackbar is shown
   * @default 3000
   */
  duration?: number;
  /**
   * Unique id of the snackbar
   */
  id?: string;
  /**
   * Position of the snackbar
   * @default top-center
   */
  position?: SnackbarPosition;
  /**
   * Ref of the parent element
   */
  parentRef?: React.MutableRefObject<HTMLDivElement>;
  /**
   * Element to focus when the snackbar is closed
   */
  lastFocusableElement?: HTMLElement;
  /**
   * The Snackbar locale.
   * @default 'en_US'
   */
  locale?: SnackbarLocale;
  /**
   * Skip the page-wide `window.__OCTUPLE_SNACK_CONFIG__` duration for this snack.
   * @default false
   */
  ignoreGlobalDuration?: boolean;
}

/**
 * Page-wide snack settings, read from `window.__OCTUPLE_SNACK_CONFIG__` when a snack is served.
 */
export type SnackGlobalConfig = {
  /**
   * Minimum duration in ms per snack type; shorter durations are raised to it.
   * `0` keeps that type on screen with a close button until dismissed.
   */
  durations?: Partial<Record<SnackbarType, number>>;
};

export interface SnackbarContainerProps {
  /**
   * Parent container on which the snackbar needs to
   * be rendered
   */
  parent?: HTMLElement;
  /**
   * The Snackbar locale.
   * @default 'en_US'
   */
  locale?: SnackbarLocale;
}

export type VoidFunction = () => void;
export interface ISnack {
  /**
   * Serves a snack.
   */
  serve: (props: SnackbarProps) => VoidFunction;
  /**
   * Serves a neutral snack.
   */
  serveNeutral: (props: SnackbarProps) => VoidFunction;
  /**
   * Serves a positive snack.
   */
  servePositive: (props: SnackbarProps) => VoidFunction;
  /**
   * Serves a warning snack.
   */
  serveWarning: (props: SnackbarProps) => VoidFunction;
  /**
   * Serves a disruptive snack.
   */
  serveDisruptive: (props: SnackbarProps) => VoidFunction;
}
