"use client";

import { App, Button, Popconfirm, Space } from "antd";
import { Eye, Pencil, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import type { Car } from "@/src/types";
import { useDeleteCar } from "@/src/hooks/use-my-cars";
import { useLocale } from "@/src/i18n/LocaleProvider";

export default function CarActions({ record }: { record: Car }) {
  const { message } = App.useApp();
  const { t } = useLocale();
  const router = useRouter();
  const deleteCar = useDeleteCar();

  const handleDelete = async () => {
    try {
      await deleteCar.mutateAsync(record.id);
      message.success(t("own.deleted"));
    } catch {
      message.error(t("own.deleteFail"));
    }
  };

  return (
    <Space size={4}>
      <Button
        type="text"
        className="!flex !h-9 !w-9 !items-center !justify-center !rounded-xl !text-[#00863e] hover:!bg-[#eaf6ef]"
        icon={<Eye size={16} />}
        onClick={() => router.push(`/cars/${record.id}`)}
      />
      <Button
        type="text"
        className="!flex !h-9 !w-9 !items-center !justify-center !rounded-xl !text-[#3f4b44] hover:!bg-[#f3f6f4]"
        icon={<Pencil size={16} />}
        onClick={() =>
          router.push(`/profile/owner/moshinalarim/qoshish/${record.id}`)
        }
      />
      <Popconfirm
        title={t("own.deleteTitle")}
        description={t("own.deleteDesc")}
        okText={t("own.deleteOk")}
        cancelText={t("own.no")}
        onConfirm={handleDelete}
      >
        <Button
          type="text"
          danger
          loading={deleteCar.isPending}
          className="!flex !h-9 !w-9 !items-center !justify-center !rounded-xl hover:!bg-red-50"
          icon={<Trash2 size={16} />}
        />
      </Popconfirm>
    </Space>
  );
}
