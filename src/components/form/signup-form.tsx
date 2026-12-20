"use client";

import { useForm } from "@tanstack/react-form";
import { useQueryClient } from "@tanstack/react-query";
import { Eye, EyeClosed, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { getMe, type UserRegisterPayload } from "@/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { useRegister } from "@/hooks";
import { getApiErrorMessage } from "@/lib/apiError";
import { getRoleDashboardPath } from "@/lib/auth";
import { userRegisterSchema } from "@/validation";

type AccountRole = "CUSTOMER" | "TECHNICIAN";

type SignupFormValues = {
  name: string;
  email: string;
  password: string;
  role: AccountRole;
  phoneNumber?: string;
  address?: string;
  userName?: string;
  bio?: string;
  hourlyRate?: number;
  experienceYears?: number;
  skills?: string[];
};

export function SignupForm({ ...props }: React.ComponentProps<typeof Card>) {
  const [showPassword, setShowPassword] = useState(false);
  const [skillInput, setSkillInput] = useState("");

  const { mutate: register, isPending: registerPending } = useRegister();
  const queryClient = useQueryClient();
  const router = useRouter();

  const form = useForm({
    defaultValues: {
      name: "",
      email: "",
      password: "",
      role: "CUSTOMER" as AccountRole,
    } as SignupFormValues,

    validators: {
      onSubmit: userRegisterSchema,
    },

    onSubmit: ({ value }) => {
      const basePayload = {
        name: value.name.trim(),
        email: value.email.trim(),
        password: value.password,
      };

      const payload: UserRegisterPayload =
        value.role === "TECHNICIAN"
          ? {
              ...basePayload,
              role: "TECHNICIAN",
              phoneNumber: value.phoneNumber?.trim(),
              address: value.address?.trim(),
              userName: value.userName?.trim(),
              bio: value.bio?.trim(),
              hourlyRate: value.hourlyRate,
              experienceYears: value.experienceYears,
              skills: (value.skills ?? [])
                .map((skill) => skill.trim())
                .filter(Boolean),
            }
          : {
              ...basePayload,
              role: "CUSTOMER",
            };

      register(payload, {
        onSuccess: async (result) => {
          const role = value.role;

          try {
            await queryClient.fetchQuery({
              queryKey: ["user"],
              queryFn: getMe,
              staleTime: 0,
            });
          } catch {
            // Redirect still runs; the dashboard guards re-check the session.
          }

          toast.success(result?.message ?? "Account created successfully.", {
            description:
              role === "TECHNICIAN"
                ? "Welcome! Complete your technician profile and add your services."
                : "Welcome to FixItNow. Start booking trusted home services.",
          });

          router.replace(getRoleDashboardPath(role));
          router.refresh();
        },
        onError: (error: unknown) => {
          toast.error("Registration failed", {
            description: getApiErrorMessage(error, "Registration failed"),
          });
        },
      });
    },
  });

  function clearTechnicianFields() {
    form.setFieldValue("phoneNumber", undefined);
    form.setFieldValue("address", undefined);
    form.setFieldValue("userName", undefined);
    form.setFieldValue("bio", undefined);
    form.setFieldValue("hourlyRate", undefined);
    form.setFieldValue("experienceYears", undefined);
    form.setFieldValue("skills", []);
    setSkillInput("");
  }

  return (
    <Card {...props}>
      <CardHeader>
        <CardTitle>Create an account</CardTitle>
        <CardDescription>
          Enter your information below to create your account.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            form.handleSubmit();
          }}
        >
          <FieldGroup>
            {/* Role */}
            <form.Field name="role">
              {(field) => {
                const isInvalid =
                  field.state.meta.isTouched && !field.state.meta.isValid;

                return (
                  <Field data-invalid={isInvalid}>
                    <FieldLabel htmlFor={field.name}>Account Type</FieldLabel>

                    <Select
                      value={field.state.value}
                      onValueChange={(nextRole) => {
                        if (
                          nextRole !== "CUSTOMER" &&
                          nextRole !== "TECHNICIAN"
                        ) {
                          return;
                        }

                        if (nextRole === "CUSTOMER") {
                          clearTechnicianFields();
                        }

                        field.handleChange(nextRole);
                        field.handleBlur();
                      }}
                    >
                      <SelectTrigger
                        id={field.name}
                        className="w-full"
                        aria-invalid={isInvalid}
                      >
                        <SelectValue placeholder="Select account type" />
                      </SelectTrigger>

                      <SelectContent>
                        <SelectItem value="CUSTOMER">
                          Customer — book home services
                        </SelectItem>
                        <SelectItem value="TECHNICIAN">
                          Technician — offer home services
                        </SelectItem>
                      </SelectContent>
                    </Select>

                    <FieldDescription>
                      Choose how you want to use FixItNow.
                    </FieldDescription>

                    {isInvalid && (
                      <FieldError errors={field.state.meta.errors} />
                    )}
                  </Field>
                );
              }}
            </form.Field>

            {/* Name */}
            <form.Field name="name">
              {(field) => {
                const isInvalid =
                  field.state.meta.isTouched && !field.state.meta.isValid;

                return (
                  <Field data-invalid={isInvalid}>
                    <FieldLabel htmlFor={field.name}>Full Name</FieldLabel>

                    <Input
                      id={field.name}
                      name={field.name}
                      type="text"
                      placeholder="John Doe"
                      autoComplete="name"
                      value={field.state.value}
                      onChange={(e) => field.handleChange(e.target.value)}
                      onBlur={field.handleBlur}
                      aria-invalid={isInvalid}
                    />

                    {isInvalid && (
                      <FieldError errors={field.state.meta.errors} />
                    )}
                  </Field>
                );
              }}
            </form.Field>

            {/* Email */}
            <form.Field name="email">
              {(field) => {
                const isInvalid =
                  field.state.meta.isTouched && !field.state.meta.isValid;

                return (
                  <Field data-invalid={isInvalid}>
                    <FieldLabel htmlFor={field.name}>Email</FieldLabel>

                    <Input
                      id={field.name}
                      type="email"
                      name={field.name}
                      placeholder="m@example.com"
                      autoComplete="email"
                      value={field.state.value}
                      onChange={(e) => field.handleChange(e.target.value)}
                      onBlur={field.handleBlur}
                      aria-invalid={isInvalid}
                    />

                    <FieldDescription>
                      We'll use this to contact you. We will not share your
                      email with anyone else.
                    </FieldDescription>

                    {isInvalid && (
                      <FieldError errors={field.state.meta.errors} />
                    )}
                  </Field>
                );
              }}
            </form.Field>

            {/* Password */}
            <form.Field name="password">
              {(field) => {
                const isInvalid =
                  field.state.meta.isTouched && !field.state.meta.isValid;

                return (
                  <Field data-invalid={isInvalid}>
                    <FieldLabel htmlFor={field.name}>Password</FieldLabel>

                    <div className="relative">
                      <Input
                        id={field.name}
                        name={field.name}
                        type={showPassword ? "text" : "password"}
                        placeholder="Enter your password"
                        autoComplete="new-password"
                        value={field.state.value}
                        onChange={(e) => field.handleChange(e.target.value)}
                        onBlur={field.handleBlur}
                        aria-invalid={isInvalid}
                        className="pr-10"
                      />

                      <button
                        className="absolute right-3 top-1/2 -translate-y-1/2"
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={
                          showPassword ? "Hide password" : "Show password"
                        }
                      >
                        {showPassword ? (
                          <EyeClosed className="size-4" />
                        ) : (
                          <Eye className="size-4" />
                        )}
                      </button>
                    </div>

                    <FieldDescription>
                      Must be at least 6 characters long.
                    </FieldDescription>

                    {isInvalid && (
                      <FieldError errors={field.state.meta.errors} />
                    )}
                  </Field>
                );
              }}
            </form.Field>

            {/* Technician-specific fields */}
            <form.Subscribe selector={(state) => state.values.role}>
              {(role) =>
                role === "TECHNICIAN" ? (
                  <FieldSet>
                    <FieldLegend variant="legend">
                      Technician Details
                    </FieldLegend>

                    <FieldGroup>
                      {/* Phone Number */}
                      <form.Field name="phoneNumber">
                        {(field) => {
                          const isInvalid =
                            field.state.meta.isTouched &&
                            !field.state.meta.isValid;

                          return (
                            <Field data-invalid={isInvalid}>
                              <FieldLabel htmlFor={field.name}>
                                Phone Number
                              </FieldLabel>

                              <Input
                                id={field.name}
                                name={field.name}
                                type="tel"
                                placeholder="01712345678"
                                autoComplete="tel"
                                value={field.state.value ?? ""}
                                onChange={(e) =>
                                  field.handleChange(
                                    e.target.value === ""
                                      ? undefined
                                      : e.target.value,
                                  )
                                }
                                onBlur={field.handleBlur}
                                aria-invalid={isInvalid}
                              />

                              <FieldDescription>
                                Required for technicians so customers can reach
                                you.
                              </FieldDescription>

                              {isInvalid && (
                                <FieldError errors={field.state.meta.errors} />
                              )}
                            </Field>
                          );
                        }}
                      </form.Field>

                      {/* Address */}
                      <form.Field name="address">
                        {(field) => {
                          const isInvalid =
                            field.state.meta.isTouched &&
                            !field.state.meta.isValid;

                          return (
                            <Field data-invalid={isInvalid}>
                              <FieldLabel htmlFor={field.name}>
                                Address (optional)
                              </FieldLabel>

                              <Input
                                id={field.name}
                                name={field.name}
                                type="text"
                                placeholder="Dhaka, Bangladesh"
                                autoComplete="street-address"
                                value={field.state.value ?? ""}
                                onChange={(e) =>
                                  field.handleChange(
                                    e.target.value === ""
                                      ? undefined
                                      : e.target.value,
                                  )
                                }
                                onBlur={field.handleBlur}
                                aria-invalid={isInvalid}
                              />

                              {isInvalid && (
                                <FieldError errors={field.state.meta.errors} />
                              )}
                            </Field>
                          );
                        }}
                      </form.Field>

                      {/* Username */}
                      <form.Field name="userName">
                        {(field) => {
                          const isInvalid =
                            field.state.meta.isTouched &&
                            !field.state.meta.isValid;

                          return (
                            <Field data-invalid={isInvalid}>
                              <FieldLabel htmlFor={field.name}>
                                Username
                              </FieldLabel>

                              <Input
                                id={field.name}
                                name={field.name}
                                type="text"
                                placeholder="e.g. kamal_tech"
                                autoComplete="username"
                                value={field.state.value ?? ""}
                                onChange={(e) =>
                                  field.handleChange(
                                    e.target.value === ""
                                      ? undefined
                                      : e.target.value,
                                  )
                                }
                                onBlur={field.handleBlur}
                                aria-invalid={isInvalid}
                              />

                              <FieldDescription>
                                Must be at least 5 characters long and unique.
                              </FieldDescription>

                              {isInvalid && (
                                <FieldError errors={field.state.meta.errors} />
                              )}
                            </Field>
                          );
                        }}
                      </form.Field>

                      {/* Bio */}
                      <form.Field name="bio">
                        {(field) => {
                          const isInvalid =
                            field.state.meta.isTouched &&
                            !field.state.meta.isValid;

                          return (
                            <Field data-invalid={isInvalid}>
                              <FieldLabel htmlFor={field.name}>Bio</FieldLabel>

                              <Textarea
                                id={field.name}
                                name={field.name}
                                placeholder="Tell customers about your experience and the services you provide..."
                                rows={4}
                                value={field.state.value ?? ""}
                                onChange={(e) =>
                                  field.handleChange(
                                    e.target.value === ""
                                      ? undefined
                                      : e.target.value,
                                  )
                                }
                                onBlur={field.handleBlur}
                                aria-invalid={isInvalid}
                              />

                              <FieldDescription>
                                Must be between 10 and 500 characters.
                              </FieldDescription>

                              {isInvalid && (
                                <FieldError errors={field.state.meta.errors} />
                              )}
                            </Field>
                          );
                        }}
                      </form.Field>

                      {/* Hourly Rate + Experience */}
                      <div className="grid gap-4 sm:grid-cols-2">
                        <form.Field name="hourlyRate">
                          {(field) => {
                            const isInvalid =
                              field.state.meta.isTouched &&
                              !field.state.meta.isValid;

                            return (
                              <Field data-invalid={isInvalid}>
                                <FieldLabel htmlFor={field.name}>
                                  Hourly Rate (৳)
                                </FieldLabel>

                                <Input
                                  id={field.name}
                                  name={field.name}
                                  type="number"
                                  min={1}
                                  step="0.01"
                                  placeholder="500"
                                  value={field.state.value ?? ""}
                                  onChange={(e) =>
                                    field.handleChange(
                                      e.target.value === ""
                                        ? undefined
                                        : Number(e.target.value),
                                    )
                                  }
                                  onBlur={field.handleBlur}
                                  aria-invalid={isInvalid}
                                />

                                {isInvalid && (
                                  <FieldError
                                    errors={field.state.meta.errors}
                                  />
                                )}
                              </Field>
                            );
                          }}
                        </form.Field>

                        <form.Field name="experienceYears">
                          {(field) => {
                            const isInvalid =
                              field.state.meta.isTouched &&
                              !field.state.meta.isValid;

                            return (
                              <Field data-invalid={isInvalid}>
                                <FieldLabel htmlFor={field.name}>
                                  Years of Experience
                                </FieldLabel>

                                <Input
                                  id={field.name}
                                  name={field.name}
                                  type="number"
                                  min={0}
                                  max={100}
                                  step="1"
                                  placeholder="5"
                                  value={field.state.value ?? ""}
                                  onChange={(e) =>
                                    field.handleChange(
                                      e.target.value === ""
                                        ? undefined
                                        : Number(e.target.value),
                                    )
                                  }
                                  onBlur={field.handleBlur}
                                  aria-invalid={isInvalid}
                                />

                                {isInvalid && (
                                  <FieldError
                                    errors={field.state.meta.errors}
                                  />
                                )}
                              </Field>
                            );
                          }}
                        </form.Field>
                      </div>

                      {/* Skills */}
                      <form.Field name="skills">
                        {(field) => {
                          const isInvalid =
                            field.state.meta.isTouched &&
                            !field.state.meta.isValid;
                          const skills = field.state.value ?? [];

                          const addSkills = (raw: string) => {
                            const incoming = raw
                              .split(",")
                              .map((skill) => skill.trim())
                              .filter(Boolean);

                            if (incoming.length === 0) {
                              return;
                            }

                            const nextSkills = [...skills];

                            for (const skill of incoming) {
                              if (
                                !nextSkills.some(
                                  (existing) =>
                                    existing.toLowerCase() ===
                                    skill.toLowerCase(),
                                )
                              ) {
                                nextSkills.push(skill);
                              }
                            }

                            field.handleChange(nextSkills);
                          };

                          return (
                            <Field data-invalid={isInvalid}>
                              <FieldLabel htmlFor={`${field.name}-input`}>
                                Skills
                              </FieldLabel>

                              <div className="flex gap-2">
                                <Input
                                  id={`${field.name}-input`}
                                  name={`${field.name}-input`}
                                  type="text"
                                  placeholder="e.g. wiring, fan repair"
                                  value={skillInput}
                                  onChange={(e) => {
                                    const nextValue = e.target.value;

                                    if (nextValue.includes(",")) {
                                      const parts = nextValue.split(",");
                                      const remainder = parts.pop() ?? "";

                                      addSkills(parts.join(","));
                                      setSkillInput(remainder.trimStart());
                                    } else {
                                      setSkillInput(nextValue);
                                    }
                                  }}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                      e.preventDefault();
                                      addSkills(skillInput);
                                      setSkillInput("");
                                    }
                                  }}
                                  onBlur={() => {
                                    if (skillInput.trim()) {
                                      addSkills(skillInput);
                                      setSkillInput("");
                                    }

                                    field.handleBlur();
                                  }}
                                />

                                <Button
                                  type="button"
                                  variant="outline"
                                  disabled={!skillInput.trim()}
                                  onClick={() => {
                                    addSkills(skillInput);
                                    setSkillInput("");
                                  }}
                                >
                                  Add
                                </Button>
                              </div>

                              {skills.length > 0 && (
                                <div className="flex flex-wrap gap-2">
                                  {skills.map((skill) => (
                                    <Badge
                                      key={skill}
                                      variant="secondary"
                                      className="gap-1"
                                    >
                                      {skill}
                                      <button
                                        type="button"
                                        aria-label={`Remove ${skill}`}
                                        onClick={() =>
                                          field.handleChange(
                                            skills.filter(
                                              (item) => item !== skill,
                                            ),
                                          )
                                        }
                                      >
                                        <X className="size-3" />
                                      </button>
                                    </Badge>
                                  ))}
                                </div>
                              )}

                              <FieldDescription>
                                Add a skill or separate multiple skills with
                                commas.
                              </FieldDescription>

                              {isInvalid && (
                                <FieldError errors={field.state.meta.errors} />
                              )}
                            </Field>
                          );
                        }}
                      </form.Field>
                    </FieldGroup>
                  </FieldSet>
                ) : null
              }
            </form.Subscribe>

            <FieldGroup>
              <Field>
                <Button disabled={registerPending} type="submit">
                  {registerPending ? (
                    <>
                      <Spinner />
                      Creating account...
                    </>
                  ) : (
                    "Create Account"
                  )}
                </Button>

                <FieldDescription className="text-center">
                  Already have an account?{" "}
                  <Link href="/login" className="underline underline-offset-4">
                    Sign in
                  </Link>
                </FieldDescription>
              </Field>
            </FieldGroup>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}
