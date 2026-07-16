import dayjs from "dayjs";

const formatDateLabel = (date: string) => {
  const d = dayjs(date);

  if (d.isToday()) return "Today";
  if (d.isYesterday()) return "Yesterday";

  // If within last 7 days → show weekday
  if (dayjs().diff(d, "day") < 7) {
    return d.format("dddd"); // Monday, Tuesday
  }

  // Otherwise full date
  return d.format("DD/MM/YYYY");
};

export default formatDateLabel;