import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

/** Lets a route be used without signing in. Every other route requires it. */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
