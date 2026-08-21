/* eslint-disable react-hooks/set-state-in-effect */
import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useAcademicYearsQuery, useInternshipPeriodsQuery } from "@/hooks/queries/useAcademicQueries";
import Select from "@/components/ui/Select";

export function useAcademicPeriodFilter() {
  const [selectedYearId, setSelectedYearId] = useState<string>("");
  const [selectedPeriodId, setSelectedPeriodId] = useState<string>("");
  const [isInitializing, setIsInitializing] = useState(true);

  const { data: yearsData, isLoading: isLoadingYears } = useAcademicYearsQuery({ per_page: 50 });
  const { data: periodsData, isLoading: isLoadingPeriods, isFetching: isFetchingPeriods } = useInternshipPeriodsQuery({
    academic_year_id: selectedYearId || undefined,
    per_page: 50,
  });

  const years = useMemo(() => yearsData?.data || [], [yearsData?.data]);
  const periods = useMemo(() => periodsData?.data || [], [periodsData?.data]);

  useEffect(() => {
    if (years.length > 0 && !selectedYearId && isInitializing) {
      const activeYear = years.find((y) => y.is_active);
      setSelectedYearId(activeYear ? String(activeYear.id) : String(years[0].id));
    }
  }, [years, selectedYearId, isInitializing]);

  useEffect(() => {
    if (selectedYearId && periods.length > 0 && isInitializing) {
      const activePeriod = periods.find((p) => p.is_active);
      setSelectedPeriodId(activePeriod ? String(activePeriod.id) : String(periods[0].id));
      setIsInitializing(false);
    } else if (selectedYearId && periods.length === 0 && !isLoadingPeriods && !isFetchingPeriods) {
       setSelectedPeriodId("");
       setIsInitializing(false);
    }
  }, [periods, selectedYearId, isInitializing, isLoadingPeriods, isFetchingPeriods]);

  const handleYearChange = useCallback((newYearId: string) => {
    setSelectedYearId(newYearId);
    setSelectedPeriodId("");
    setIsInitializing(true);
  }, []);

  const yearOptions = useMemo(() => {
    return [
      { value: "", label: "Pilih Tahun Ajaran" },
      ...years.map((y) => ({ value: String(y.id), label: y.name })),
    ];
  }, [years]);

  const periodOptions = useMemo(() => {
    return [
      { value: "", label: "Pilih Periode" },
      ...periods.map((p) => ({ value: String(p.id), label: p.name })),
    ];
  }, [periods]);

  const AcademicYearSelect = (
    <Select
      value={selectedYearId}
      onChange={(e) => handleYearChange(e.target.value)}
      options={yearOptions}
      disabled={isLoadingYears}
    />
  );

  const PeriodSelect = (
    <Select
      value={selectedPeriodId}
      onChange={(e) => setSelectedPeriodId(e.target.value)}
      options={periodOptions}
      disabled={isLoadingPeriods || !selectedYearId || periods.length === 0}
    />
  );

  return {
    selectedYearId,
    selectedPeriodId,
    AcademicYearSelect,
    PeriodSelect,
    isLoading: isLoadingYears || isLoadingPeriods,
  };
}
