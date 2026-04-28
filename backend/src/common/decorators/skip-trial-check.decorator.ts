import { SetMetadata } from '@nestjs/common';

export const SKIP_TRIAL_CHECK_KEY = 'skipTrialCheck';

/** Rotas onde o trial expirado ainda pode acessar (ex.: dados da loja / conta). */
export const SkipTrialCheck = () => SetMetadata(SKIP_TRIAL_CHECK_KEY, true);
