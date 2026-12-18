import { Pressable, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Card } from "@/components/ui/Card";

interface SearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  filterCount?: number;
  onFilterPress?: () => void;
}

export function SearchBar({
  value,
  onChangeText,
  placeholder = "Search IMEI or model",
  filterCount = 0,
  onFilterPress,
}: SearchBarProps) {
  return (
    <Card className="flex flex-row items-center justify-between">
      <Ionicons name="search-outline" size={18} color="#71717a" />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#a1a1aa"
        autoCapitalize="none"
        autoCorrect={false}
        className="flex-1 px-2.5 text-base text-text-on-surface"
      />
      {onFilterPress ? (
        <Pressable
          onPress={onFilterPress}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={filterCount > 0 ? `Filters active: ${filterCount}` : "Open filters"}
          className="relative rounded-lg bg-surface-secondary p-2 active:opacity-70"
        >
          <Ionicons name="options-outline" size={18} color="#71717a" />
          {filterCount > 0 ? (
            <View className="absolute -right-1 -top-1 h-4 w-4 items-center justify-center rounded-full bg-text-muted-foreground">
              <Text className="text-[9px] font-bold text-white">{filterCount}</Text>
            </View>
          ) : null}
        </Pressable>
      ) : filterCount > 0 ? (
        <View className="rounded-lg bg-text-muted-foreground px-2 py-1" accessibilityLabel={`${filterCount} filters active`}>
          <Text className="text-[10px] font-bold text-white">{filterCount}</Text>
        </View>
      ) : null}
    </Card>
  );
}