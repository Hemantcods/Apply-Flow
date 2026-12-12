function isWithin24Hours(timeStr: string) {
  return isWithinHours(timeStr, 24);
}

function isWithinHours(timeStr: string, hours: number): boolean {
  const match = timeStr.match(/^(\d+)\s*(m|h|d|w|mo)$/i);

  if (!match) return false;

  const value = Number(match[1]);
  const unit = match[2].toLowerCase();

  let ageHours = 0;
  switch (unit) {
    case "m":
      ageHours = value / 60;
      break;
    case "h":
      ageHours = value;
      break;
    case "d":
      ageHours = value * 24;
      break;
    case "w":
      ageHours = value * 24 * 7;
      break;
    case "mo":
      ageHours = value * 24 * 30;
      break;
    default:
      return false;
  }

  return ageHours <= hours;
}

function parseLinkedInTime(timeStr: string): Date | null {
  const now = new Date();

  const match = timeStr.match(/^(\d+)\s*(m|h|d|w|mo)$/i);

  if (!match) return null;

  const value = Number(match[1]);
  const unit = match[2].toLowerCase();

  switch (unit) {
    case "m":
      now.setMinutes(now.getMinutes() - value);
      break;

    case "h":
      now.setHours(now.getHours() - value);
      break;

    case "d":
      now.setDate(now.getDate() - value);
      break;

    case "w":
      now.setDate(now.getDate() - value * 7);
      break;

    case "mo":
      now.setMonth(now.getMonth() - value);
      break;
  }

  return now;
}

export { isWithin24Hours, isWithinHours, parseLinkedInTime };
