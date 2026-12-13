import { useState } from "react";
import styles from "./PhoneInput.module.scss";

interface CountryCode {
  code: string;
  label: string;
}

interface PhoneInputProps {
  countries: CountryCode[];
  placeholder?: string;
  onChange?: (phoneNumber: string) => void;
  selectPosition?: "start" | "end"; 
}

const PhoneInput: React.FC<PhoneInputProps> = ({
  countries,
  placeholder = "+1 (555) 000-0000",
  onChange,
  selectPosition = "start", 
}) => {
  const [selectedCountry, setSelectedCountry] = useState<string>("US");
  const [phoneNumber, setPhoneNumber] = useState<string>("+1");

  const countryCodes: Record<string, string> = countries.reduce(
    (acc, { code, label }) => ({ ...acc, [code]: label }),
    {}
  );

  const handleCountryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newCountry = e.target.value;
    setSelectedCountry(newCountry);
    setPhoneNumber(countryCodes[newCountry]);
    if (onChange) {
      onChange(countryCodes[newCountry]);
    }
  };

  const handlePhoneNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newPhoneNumber = e.target.value;
    setPhoneNumber(newPhoneNumber);
    if (onChange) {
      onChange(newPhoneNumber);
    }
  };

  return (
    <div className={styles.wrapper}>
      {}
      {selectPosition === "start" && (
        <div className={styles.selectWrapStart}>
          <select
            value={selectedCountry}
            onChange={handleCountryChange}
            className={`${styles.countrySelect} ${styles.countrySelectStart}`}
          >
            {countries.map((country) => (
              <option
                key={country.code}
                value={country.code}
                className={styles.option}
              >
                {country.code}
              </option>
            ))}
          </select>
          <div className={styles.chevronWrap}>
            <svg
              className={styles.chevronIcon}
              width="20"
              height="20"
              viewBox="0 0 20 20"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M4.79175 7.396L10.0001 12.6043L15.2084 7.396"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>
      )}

      {}
      <input
        type="tel"
        value={phoneNumber}
        onChange={handlePhoneNumberChange}
        placeholder={placeholder}
        className={`${styles.phoneInput} ${
          selectPosition === "start"
            ? styles.phoneInputSelectStart
            : styles.phoneInputSelectEnd
        }`}
      />

      {}
      {selectPosition === "end" && (
        <div className={styles.selectWrapEnd}>
          <select
            value={selectedCountry}
            onChange={handleCountryChange}
            className={`${styles.countrySelect} ${styles.countrySelectEnd}`}
          >
            {countries.map((country) => (
              <option
                key={country.code}
                value={country.code}
                className={styles.option}
              >
                {country.code}
              </option>
            ))}
          </select>
          <div className={styles.chevronWrap}>
            <svg
              className={styles.chevronIcon}
              width="20"
              height="20"
              viewBox="0 0 20 20"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M4.79175 7.396L10.0001 12.6043L15.2084 7.396"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>
      )}
    </div>
  );
};

export default PhoneInput;
