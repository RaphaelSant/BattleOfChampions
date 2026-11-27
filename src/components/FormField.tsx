import { type Control, Controller, type FieldValues, type Path } from "react-hook-form";
import { View } from "react-native";
import { HelperText, TextInput, type TextInputProps } from "react-native-paper";

type Props<T extends FieldValues> = Omit<TextInputProps, "value" | "onChangeText" | "error"> & {
  control: Control<T>;
  name: Path<T>;
};

/** TextInput do Paper ligado ao react-hook-form, com mensagem de erro. */
export function FormField<T extends FieldValues>({ control, name, ...props }: Props<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
        <View>
          <TextInput
            mode="outlined"
            value={value ?? ""}
            onChangeText={onChange}
            onBlur={onBlur}
            error={!!error}
            {...props}
          />
          {error ? (
            <HelperText type="error" visible>
              {error.message}
            </HelperText>
          ) : null}
        </View>
      )}
    />
  );
}
