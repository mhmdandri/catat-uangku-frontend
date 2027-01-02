import React from "react";
import { Label } from "../ui/label";
import { Skeleton } from "../ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { Input } from "../ui/input";
import { CurrencyInput } from "../ui/CurrencyInput";
import { Textarea } from "../ui/textarea";
import { AccountLogo } from "../ui/AccountLogo";
import type { AccountType } from "@/lib/types/account";

interface ExpenseFormProps {
  accounts: {
    id: string;
    name: string;
    type?: AccountType;
    provider_code?: string | null;
    currency?: string | null;
  }[];
  isAccountsLoading: boolean;
  accountsError: string | null;
  isAccountFieldDisabled: boolean;
  formData: {
    account: string;
    amount: string;
    title: string;
    description: string;
  };
  isSubmitting: boolean;
  fetchAccounts: () => void;
  handleInputChange: (field: string, value: string) => void;
  renderCategoryContent: () => React.ReactNode;
  renderFetchError: (
    errorMessage: string,
    retryAction: () => void
  ) => React.ReactNode;
}

const ExpenseForm = ({
  accounts,
  isAccountsLoading,
  accountsError,
  isAccountFieldDisabled,
  formData: { account, amount, title, description },
  isSubmitting,
  fetchAccounts,
  handleInputChange,
  renderCategoryContent,
  renderFetchError,
}: ExpenseFormProps) => {
  const selectedCurrency =
    accounts.find((acc) => acc.id === account)?.currency || "IDR";

  return (
    <>
      <div className="grid gap-2">
        <Label>Pilih Akun</Label>
        {isAccountsLoading ? (
          <Skeleton className="h-10 w-full" />
        ) : accountsError ? (
          renderFetchError(accountsError, fetchAccounts)
        ) : (
          <>
            <Select
              value={account}
              onValueChange={(value) => handleInputChange("account", value)}
              disabled={isAccountFieldDisabled}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Pilih akun" />
              </SelectTrigger>
              <SelectContent>
                {accounts.map((account) => (
                  <SelectItem key={account.id} value={account.id}>
                    <span className="inline-flex items-center gap-2">
                      <AccountLogo
                        type={account.type ?? "bank"}
                        providerCode={account.provider_code}
                        size="xs"
                      />
                      <span>{account.name}</span>
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {accounts.length === 0 && (
              <p className="text-xs text-amber-600 dark:text-amber-400">
                Belum ada rekening yang sesuai. Tambahkan rekening di menu
                Rekening terlebih dahulu.
              </p>
            )}
          </>
        )}
      </div>
      <div className="grid gap-2">
        <Label>Nominal</Label>
        <CurrencyInput
          value={amount}
          onValueChange={(val) => handleInputChange("amount", val)}
          currency={selectedCurrency}
          disabled={isSubmitting}
        />
      </div>
      <div className="grid gap-2">
        <Label>Judul</Label>
        <Input
          type="text"
          value={title}
          onChange={(e) => handleInputChange("title", e.target.value)}
          placeholder="cth: beli kopi dan makan"
          disabled={isSubmitting}
        ></Input>
      </div>
      <div className="grid gap-2">
        <Label>Category</Label>
        <div className={isSubmitting ? "pointer-events-none opacity-60" : ""}>
          {renderCategoryContent()}
        </div>
      </div>
      <div className="grid gap-2">
        <Label>Deskripsi</Label>
        <Textarea
          value={description}
          onChange={(e) => handleInputChange("description", e.target.value)}
          placeholder="beli kopi dan makan di warung pak eko"
          disabled={isSubmitting}
        ></Textarea>
      </div>
    </>
  );
};

export default ExpenseForm;
