import { FC, ReactNode, FormEvent } from "react";

interface FormProps {
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  children: ReactNode;
}

const Form: FC<FormProps> = ({ onSubmit, children }) => {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault(); 
        onSubmit(event);
      }}
    >
      {children}
    </form>
  );
};

export default Form;
