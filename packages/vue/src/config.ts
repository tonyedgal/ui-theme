import { resolveThemeConfig } from '@ui-theme/core/internal';

export const normalizeConfig = resolveThemeConfig;

export type ResolvedConfig = ReturnType<typeof normalizeConfig>;
