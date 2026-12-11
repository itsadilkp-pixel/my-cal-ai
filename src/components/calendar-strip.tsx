import { ScrollView, Text, Pressable, View } from 'react-native';

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

/**
 * The 21-day strip. Every day up to today is selectable; a future day is drawn
 * but refuses selection, so the strip keeps its week shape without offering a
 * date that cannot have meals yet.
 */
export function CalendarStrip({
  days,
  selected,
  today,
  onSelect,
}: {
  days: string[];
  selected: string;
  today: string;
  onSelect: (day: string) => void;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerClassName="gap-1 px-[26px]"
      accessibilityLabel="Meal history calendar"
    >
      {days.map((day, index) => {
        const future = day > today;
        const isSelected = day === selected;
        const isToday = day === today;
        return (
          <Pressable
            key={day}
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected, disabled: future }}
            accessibilityLabel={`${day}${isToday ? ', today' : ''}`}
            disabled={future}
            onPress={() => onSelect(day)}
            className={`w-[38px] items-center rounded-xl py-2 ${isSelected ? 'bg-black' : ''}`}
          >
            <Text className={`text-[10px] uppercase ${isSelected ? 'text-[#B0B4BA]' : future ? 'text-[#C9C9CF]' : 'text-[#9A9AA2]'}`}>
              {WEEKDAYS[index % 7]}
            </Text>
            <Text className={`mt-0.5 text-sm font-semibold ${isSelected ? 'text-white' : future ? 'text-[#C9C9CF]' : 'text-black'}`}>
              {Number(day.slice(-2))}
            </Text>
            <View className={`mt-1 h-1 w-1 rounded-full ${isToday ? (isSelected ? 'bg-white' : 'bg-black') : 'bg-transparent'}`} />
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
