import { Text, type StyleProp, type TextStyle } from 'react-native';
import { colors } from '@/theme';

type Props = {
  text: string;
  query: string;
  style?: StyleProp<TextStyle>;
  highlightStyle?: StyleProp<TextStyle>;
};

export function HighlightedText({ text, query, style, highlightStyle }: Props) {
  const q = query.trim();
  if (!q) {
    return <Text style={style}>{text}</Text>;
  }

  const parts = splitByQuery(text, q);
  return (
    <Text style={style}>
      {parts.map((part, i) =>
        part.match ? (
          <Text key={i} style={[defaultHighlight, highlightStyle]}>
            {part.value}
          </Text>
        ) : (
          part.value
        ),
      )}
    </Text>
  );
}

const defaultHighlight: TextStyle = {
  backgroundColor: '#FFE58F',
  color: colors.text,
};

type Part = { value: string; match: boolean };

function splitByQuery(text: string, query: string): Part[] {
  const lower = text.toLowerCase();
  const needle = query.toLowerCase();
  const parts: Part[] = [];
  let i = 0;
  while (i < text.length) {
    const idx = lower.indexOf(needle, i);
    if (idx === -1) {
      parts.push({ value: text.slice(i), match: false });
      break;
    }
    if (idx > i) parts.push({ value: text.slice(i, idx), match: false });
    parts.push({ value: text.slice(idx, idx + needle.length), match: true });
    i = idx + needle.length;
  }
  return parts;
}
