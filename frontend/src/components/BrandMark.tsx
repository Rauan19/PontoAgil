import type { ImgHTMLAttributes } from 'react';
import logo from '@/assets/logoPontoAgilfaviconsenfundo.png';

type Props = Omit<ImgHTMLAttributes<HTMLImageElement>, 'width' | 'height'> & {
  /** Tamanho em px (quadrado). */
  size?: number;
};

export function BrandMark({ size = 28, className, ...rest }: Props) {
  return (
    <img
      className={className}
      src={logo}
      width={size}
      height={size}
      alt=""
      aria-hidden
      loading="lazy"
      decoding="async"
      style={{ objectFit: 'contain' }}
      {...rest}
    />
  );
}
