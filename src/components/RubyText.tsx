import React, { useMemo } from 'react';
import { tokenizeRuby } from '../utils/furigana';

interface RubyTextProps {
  text: string;
  className?: string;
  rtClassName?: string;
}

/**
 * 漢字の上に小さなふりがな（ルビ）を表示するコンポーネント。
 * 小学生が一人でスラスラ読めるよう、インライン注釈と辞書の両方を <ruby> へ変換します。
 */
export const RubyText: React.FC<RubyTextProps> = ({
  text,
  className = '',
  rtClassName = '',
}) => {
  const tokens = useMemo(() => tokenizeRuby(text), [text]);

  return (
    <span className={`ruby-text ${className}`}>
      {tokens.map((tok, i) =>
        tok.type === 'ruby' ? (
          <ruby key={i}>
            {tok.base}
            <rp>（</rp>
            <rt className={rtClassName}>{tok.reading}</rt>
            <rp>）</rp>
          </ruby>
        ) : (
          <React.Fragment key={i}>{tok.text}</React.Fragment>
        )
      )}
    </span>
  );
};
