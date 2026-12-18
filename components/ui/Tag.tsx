import { Pressable, Text } from "react-native";

interface TagProps {
  label: string;
  selected?: boolean;
  onPress: () => void;
}

export function Tag({ label, selected = false, onPress }: TagProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      className={`h-9 shrink-0 items-center justify-center rounded-lg px-3.5 active:opacity-80 ${
        selected ? "bg-brand-primary" : "bg-surface-secondary"
      }`}
    >
      <Text
        className={`text-xs ${
          selected ? "font-semibold text-brand-primary-foreground" : "font-medium text-text-muted-foreground"
        }`}
        style={{
          includeFontPadding: false,
          textAlignVertical: "center",
        }}
        numberOfLines={1}
      >
        {label}
      </Text>
    </Pressable>
  );
}