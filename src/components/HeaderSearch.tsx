"use client";

import { Button, Form, Input, Select } from "antd";
import { CarFront, MapPin, Search, Tags } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useRegions } from "../hooks/use-regions";
import { useBrandModels, useBrands } from "../hooks/use-brands";
import { brandLabel } from "../lib/media";

const ALL_BRANDS = "ALL";

type SearchValues = {
  regionId?: string;
  brand?: string;
  model?: string;
};

export default function HeaderSearch() {
  const [form] = Form.useForm<SearchValues>();
  const router = useRouter();
  const [selectedBrand, setSelectedBrand] = useState<string>(ALL_BRANDS);

  const { data: regionsData, isLoading: regionsLoading } = useRegions();
  const { data: brandsData, isLoading: brandsLoading } = useBrands({
    limit: 500,
  });

  const brands = brandsData?.items ?? [];
  const selectedBrandId =
    selectedBrand === ALL_BRANDS
      ? undefined
      : brands.find((b) => b.name === selectedBrand)?.id;

  const { data: modelsData, isLoading: modelsLoading } = useBrandModels(
    selectedBrandId,
    { limit: 1000 },
  );
  const models = modelsData?.items ?? [];

  const regions = Array.isArray(regionsData) ? regionsData : [];

  const brandOptions = useMemo(
    () => [
      { label: "Barcha brandlar", value: ALL_BRANDS },
      ...brands.map((item) => ({
        label: brandLabel(item.name),
        value: item.name,
      })),
    ],
    [brands],
  );

  const modelOptions = useMemo(
    () =>
      models.map((model) => ({
        label: model.name,
        value: model.name,
      })),
    [models],
  );

  const onFinish = (values: SearchValues) => {
    const params = new URLSearchParams();

    if (values.regionId) params.set("regionId", values.regionId);
    if (values.brand && values.brand !== ALL_BRANDS) {
      params.set("brand", values.brand);
    }
    if (values.model) params.set("model", values.model);

    const query = params.toString();
    router.push(query ? `/cars?${query}` : "/cars");
  };

  const fieldClass =
    "group flex h-12 flex-1 items-center gap-2.5 rounded-[12px] border border-[#e3e8e5] bg-white px-3 py-1 transition-all duration-200 hover:border-[#cbded3] focus-within:border-[#00863e] focus-within:shadow-[0_0_0_3px_rgba(0,134,62,0.07)]";

  const itemClass =
    "!mb-0 min-w-0 flex-1 [&_.ant-form-item-control-input]:!min-h-0 [&_.ant-form-item-control-input-content]:min-w-0";

  const iconClass =
    "flex h-6 w-6 shrink-0 items-center justify-center text-[#44524a]";

  const selectClass =
    "!h-auto w-full !border-0 !bg-transparent !p-0 !shadow-none [&_.ant-select-selector]:!h-auto [&_.ant-select-selector]:!min-h-0 [&_.ant-select-selector]:!border-0 [&_.ant-select-selector]:!bg-transparent [&_.ant-select-selector]:!p-0 [&_.ant-select-selector]:!shadow-none [&_.ant-select-selection-item]:!text-[14px] [&_.ant-select-selection-item]:!font-medium [&_.ant-select-selection-item]:!leading-[1.4] [&_.ant-select-selection-item]:!text-[#17211c] [&_.ant-select-selection-placeholder]:!text-[13px] [&_.ant-select-selection-placeholder]:!font-normal [&_.ant-select-selection-placeholder]:!text-[#9aa19d] [&_.ant-select-arrow]:!text-[#8a9690]";

  const onSelectOpenChange = (open: boolean) => {
    if (open) window.dispatchEvent(new Event("rent-select-open"));
  };

  return (
    // <Form
    //   form={form}
    //   onFinish={onFinish}
    //   layout="vertical"
    //   initialValues={{ brand: ALL_BRANDS }}
    //   className="w-full rounded-[18px] border border-[#e8ede9] bg-white p-2.5 shadow-[0_6px_24px_rgba(20,35,28,0.05)] max-[600px]:p-2.5 sm:p-3"
    // >
    //   <div className="mb-2.5 flex items-center gap-2 px-1 sm:mb-3">
    //     <Search size={16} strokeWidth={2.4} className="shrink-0 text-[#00863e]" />
    //     <h2 className="m-0 text-[13px] font-bold leading-tight text-[#17211c] sm:text-sm">
    //       O‘zingizga mos mashinani qidiring
    //     </h2>
    //   </div>

    //   <div className="flex w-full min-w-0 flex-col gap-2 sm:gap-2.5 lg:flex-row lg:items-stretch">

    //     <div className={fieldClass}>
    //       <div className={iconClass}>
    //         <Tags size={17} strokeWidth={1.9} />
    //       </div>
    //       <div className="flex min-w-0 flex-1 flex-col">
    //         <Form.Item name="brand" className={itemClass}>
    //           <Select
    //             size="large"
    //             showSearch
    //             loading={brandsLoading}
    //             placeholder="Brand tanlang"
    //             optionFilterProp="label"
    //             options={brandOptions}
    //             className={selectClass}
    //             listHeight={240}
    //             getPopupContainer={() => document.body}
    //             classNames={{ popup: { root: "rent-select-dropdown" } }}
    //             placement="bottomLeft"
    //             onOpenChange={onSelectOpenChange}
    //             onChange={(value: string) => {
    //               setSelectedBrand(value);
    //               form.setFieldValue("model", undefined);
    //             }}
    //           />
    //         </Form.Item>
    //       </div>
    //     </div>

    //     <div className={`${fieldClass} max-[600px]:hidden`}>
    //       <div className={iconClass}>
    //         <CarFront size={17} strokeWidth={1.9} />
    //       </div>
    //       <div className="flex min-w-0 flex-1 flex-col">
    //         <Form.Item name="model" className={itemClass}>
    //           <Select
    //             size="large"
    //             showSearch
    //             allowClear
    //             loading={modelsLoading}
    //             disabled={selectedBrand === ALL_BRANDS}
    //             placeholder={
    //               selectedBrand === ALL_BRANDS
    //                 ? "Avval brand tanlang"
    //                 : "Modelni tanlang"
    //             }
    //             optionFilterProp="label"
    //             options={modelOptions}
    //             className={selectClass}
    //             listHeight={240}
    //             getPopupContainer={() => document.body}
    //             classNames={{ popup: { root: "rent-select-dropdown" } }}
    //             placement="bottomLeft"
    //             onOpenChange={onSelectOpenChange}
    //           />
    //         </Form.Item>
    //       </div>
    //     </div>

    //     <Button
    //       type="primary"
    //       htmlType="submit"
    //       size="large"
    //       icon={<Search size={18} strokeWidth={2.3} />}
    //       className="h-12! w-full! rounded-[10px]! !bg-[#00863e] text-[13px]! font-bold shadow-none hover:!bg-[#006f35] lg:w-auto! lg:min-w-[160px]! lg:text-sm!"
    //     >
    //       Qidirish
    //     </Button>
    //   </div>
    // </Form>
    <div className={fieldClass}>
      <div className={iconClass}>
        <Search size={17} strokeWidth={1.9} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <Form.Item name="regionId" className={itemClass}>
          {/* <Select
            size="large"
            showSearch
            allowClear
            loading={regionsLoading}
            placeholder="Qidirish"
            optionFilterProp="label"
            options={regions.map((region) => ({
              label: region.nameUz || region.name,
              value: region.id,
            }))}
            className={selectClass}
            listHeight={240}
            getPopupContainer={() => document.body}
            classNames={{ popup: { root: "rent-select-dropdown" } }}
            placement="bottomLeft"
            onOpenChange={onSelectOpenChange}
          /> */}
          <Input placeholder="Qidirish"  className={selectClass}/>
        </Form.Item>
      </div>
    </div>
  );
}
