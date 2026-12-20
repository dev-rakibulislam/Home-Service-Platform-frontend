"use client";

import { useForm } from "@tanstack/react-form";
import { useQueryClient } from "@tanstack/react-query";
import { cn } from "cn";
import { Eye, EyeClosed } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { getMe } from "@/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import siteDetails from "@/config/publicSiteData";
import { useLogin } from "@/hooks";
import { getApiErrorMessage } from "@/lib/apiError";
import {
  getRoleDashboardPath,
  getSafeCallbackUrl,
  isUserRole,
} from "@/lib/auth";
import { userLoginSchema } from "@/validation";

export function LoginForm({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const [showPassword, setShowPassword] = useState(false);
  const { mutate: login, isPending: loginPending } = useLogin();
  const queryClient = useQueryClient();
  const router = useRouter();
  const searchParams = useSearchParams();

  const callbackUrl = getSafeCallbackUrl(searchParams.get("callbackUrl"));

  const form = useForm({
    defaultValues: {
      email: "",
      password: "",
    },
    validators: { onSubmit: userLoginSchema },
    onSubmit: ({ value }) => {
      const loginData = {
        email: value.email.trim(),
        password: value.password,
      };

      login(loginData, {
        onSuccess: async (result) => {
          try {
            const meResponse = await queryClient.fetchQuery({
              queryKey: ["user"],
              queryFn: getMe,
              staleTime: 0,
            });

            const role = meResponse?.data?.role;

            if (!isUserRole(role)) {
              throw new Error("Unable to determine your account role.");
            }

            toast.success(result?.message ?? "Login successful", {
              description: "Welcome back",
            });

            router.replace(callbackUrl ?? getRoleDashboardPath(role));
            router.refresh();
          } catch (error) {
            toast.error("Unable to complete login", {
              description: getApiErrorMessage(
                error,
                "Could not load your account profile. Please try again.",
              ),
            });
          }
        },
        onError: (error: unknown) => {
          toast.error("Login failed", {
            description: getApiErrorMessage(
              error,
              "Invalid email or password.",
            ),
          });
        },
      });
    },
  });

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card className="overflow-hidden p-0">
        <CardContent className="grid p-0 md:grid-cols-2">
          <form
            className="p-6 md:p-8"
            onSubmit={(e) => {
              e.preventDefault();
              form.handleSubmit();
            }}
          >
            <FieldGroup>
              <div className="flex flex-col items-center gap-2 text-center">
                <h1 className="text-2xl font-bold">Welcome back</h1>
                <p className="text-balance text-muted-foreground">
                  <span>Login to your </span>
                  <span>
                    <Link
                      href={"/"}
                      className="cursor-pointer hover:underline text-[#007596]"
                    >
                      {siteDetails.name}
                    </Link>
                    <span> account</span>
                  </span>
                </p>
              </div>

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
                      {isInvalid && (
                        <FieldError errors={field.state.meta.errors} />
                      )}
                    </Field>
                  );
                }}
              </form.Field>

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
                          value={field.state.value}
                          onChange={(e) => field.handleChange(e.target.value)}
                          onBlur={field.handleBlur}
                          autoComplete="current-password"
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
                      {isInvalid && (
                        <FieldError errors={field.state.meta.errors} />
                      )}
                    </Field>
                  );
                }}
              </form.Field>

              <Button disabled={loginPending} type="submit">
                {loginPending ? (
                  <>
                    <Spinner /> submitting
                  </>
                ) : (
                  "Submit"
                )}
              </Button>

              <FieldDescription className="text-center">
                Don&apos;t have an account?{" "}
                <Link href="/register">Sign up</Link>
              </FieldDescription>
            </FieldGroup>
          </form>
          <div className="flex items-center justify-center bg-muted">
            {/* biome-ignore lint/performance/noImgElement: image rendering */}
            <img
              src="/ogimg.jfif"
              alt="FixItNow"
              className="h-full w-full object-center"
            />
          </div>
        </CardContent>
      </Card>

      <FieldDescription className="px-6 text-center">
        By clicking continue, you agree to our <a href="/">Terms of Service</a>{" "}
        and <a href="/">Privacy Policy</a>.
      </FieldDescription>
    </div>
  );
}
