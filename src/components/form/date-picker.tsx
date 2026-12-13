import { useEffect } from "react";
import flatpickr from "flatpickr";
import "flatpickr/dist/flatpickr.css";
import monthSelectPlugin from "flatpickr/dist/plugins/monthSelect";
import "flatpickr/dist/plugins/monthSelect/style.css";
import { Portuguese } from "flatpickr/dist/l10n/pt.js";
import Label from "./Label";
import styles from "./date-picker.module.scss";
import { CalenderIcon } from "../../icons";
import Hook = flatpickr.Options.Hook;
import DateOption = flatpickr.Options.DateOption;

type PropsType = {
  id: string;
  mode?: "single" | "multiple" | "range" | "time" | "month";
  onChange?: Hook | Hook[];
  defaultDate?: DateOption;
  label?: string;
  placeholder?: string;
};

export default function DatePicker({
  id,
  mode,
  onChange,
  label,
  defaultDate,
  placeholder,
}: PropsType) {
  useEffect(() => {
    const options: flatpickr.Options.Options = {
      mode: mode === "month" ? "single" : mode || "single",
      dateFormat: mode === "month" ? "Y-m" : "Y-m-d",
      altInput: mode !== "month",
      altFormat: mode === "month" ? "F Y" : "d/m/Y",
      defaultDate,
      onChange,
      locale: Portuguese,
    };

    if (mode === "month") {
      options.plugins = [
        monthSelectPlugin({
          shorthand: true, 
          altFormat: "F Y", 
        }),
      ];
    }

    const flatPickrInstance = flatpickr(`#${id}`, options);

    return () => {
      const instance = Array.isArray(flatPickrInstance)
        ? flatPickrInstance[0]
        : flatPickrInstance;
      instance?.destroy();
    };
  }, [mode, onChange, id, defaultDate]);

  return (
    <div>
      {label && <Label htmlFor={id}>{label}</Label>}

      <div className={styles.wrapper}>
        <input
          id={id}
          placeholder={placeholder}
          className={styles.input}
        />

        <span className={styles.iconWrap}>
          <CalenderIcon className={styles.calendarIcon} />
        </span>
      </div>
    </div>
  );
}
