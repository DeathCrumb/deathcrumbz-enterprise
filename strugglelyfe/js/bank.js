/* Struggle Lyfe — Checking / Savings / Loans / Direct Deposit (SLBankJobs.cpp) */
(function (SL) {
  "use strict";

  var bank = SL.bank = {};

  bank.logTx = function (label, delta) {
    var S = SL.state;
    S.bankTx.unshift({ day: S.day, hour: S.hour, label: label, delta: delta });
    if (S.bankTx.length > 15) S.bankTx.length = 15;
  };

  bank.loanLimit = function () {
    return Math.max(1000, SL.state.lvl * 1000);
  };

  bank.overdue = function () {
    var S = SL.state;
    return S.debt > 0 && S.loanDueDay > 0 && S.day >= S.loanDueDay;
  };

  bank.deposit = function (amt) {
    var S = SL.state;
    amt = Math.floor(amt);
    if (amt <= 0 || amt > S.cash + 0.001) return false;
    amt = Math.min(amt, S.cash);
    S.cash -= amt;
    S.bank += amt;
    bank.logTx("Cash deposit", amt);
    SL.say("Deposited " + SL.money(amt) + " into Checking. Bank: " + SL.money(S.bank));
    return true;
  };

  bank.withdraw = function (amt) {
    var S = SL.state;
    amt = Math.floor(amt);
    if (amt <= 0 || amt > S.bank + 0.001) return false;
    amt = Math.min(amt, S.bank);
    S.bank -= amt;
    S.cash += amt;
    bank.logTx("Cash withdrawal", -amt);
    SL.say("Withdrew " + SL.money(amt) + " from Checking. Cash: " + SL.money(S.cash));
    return true;
  };

  bank.toSavings = function (amt) {
    var S = SL.state;
    amt = Math.floor(amt);
    if (amt <= 0 || amt > S.bank + 0.001) return false;
    amt = Math.min(amt, S.bank);
    S.bank -= amt;
    S.savings += amt;
    bank.logTx("Transfer to Savings", -amt);
    SL.say("Moved " + SL.money(amt) + " to Savings (2%/day interest).");
    return true;
  };

  bank.fromSavings = function (amt) {
    var S = SL.state;
    amt = Math.floor(amt);
    if (amt <= 0 || amt > S.savings + 0.001) return false;
    amt = Math.min(amt, S.savings);
    S.savings -= amt;
    S.bank += amt;
    bank.logTx("Transfer from Savings", amt);
    SL.say("Moved " + SL.money(amt) + " from Savings to Checking.");
    return true;
  };

  bank.takeLoan = function (amt) {
    var S = SL.state;
    amt = Math.floor(amt);
    var lim = bank.loanLimit();
    if (amt <= 0 || bank.overdue() || S.debt + amt > lim + 0.001) return false;
    S.debt += amt;
    S.bank += amt;
    if (S.loanDueDay <= S.day) S.loanDueDay = S.day + 5;
    bank.logTx("Bank loan issued", amt);
    SL.say("Loan approved: +" + SL.money(amt) + " to Checking. Debt: " + SL.money(S.debt) + " (5%/day, due Day " + S.loanDueDay + ").");
    return true;
  };

  bank.repayLoan = function (amt) {
    var S = SL.state;
    amt = Math.floor(amt);
    if (amt <= 0 || S.debt <= 0) return false;
    var pay = Math.min(amt, S.debt);
    if (S.bank + S.cash + 0.001 < pay) return false;
    var fromBank = Math.min(S.bank, pay);
    var fromCash = Math.max(0, pay - fromBank);
    S.bank -= fromBank;
    S.cash -= fromCash;
    S.debt = Math.max(0, S.debt - pay);
    if (S.debt < 1) { S.debt = 0; S.loanDueDay = 0; }
    bank.logTx("Loan payment", -pay);
    if (S.debt <= 0) SL.say("Paid off your loan (-" + SL.money(pay) + ")! Credit clear.");
    else SL.say("Paid " + SL.money(pay) + " toward loan. Remaining debt: " + SL.money(S.debt));
    return true;
  };

  bank.tickDaily = function () {
    var S = SL.state;
    if (S.bankLastIntDay <= 0) { S.bankLastIntDay = S.day; return; }
    while (S.bankLastIntDay < S.day) {
      S.bankLastIntDay++;
      if (S.savings >= 50) {
        var interest = Math.max(1, Math.round(S.savings * 0.02));
        S.savings += interest;
        bank.logTx("Savings interest (2%)", interest);
        SL.say("Bank Savings earned +" + SL.money(interest) + " interest (Savings: " + SL.money(S.savings) + ").");
      }
      if (S.debt > 0) {
        var fee = Math.max(1, Math.round(S.debt * 0.05));
        S.debt += fee;
        bank.logTx("Loan interest (5%)", -fee);
        if (S.loanDueDay > 0 && S.bankLastIntDay >= S.loanDueDay) {
          SL.addHeat(2);
          SL.say("OVERDUE LOAN (" + SL.money(S.debt) + ")! Bank flagged collections (+2 heat). Repay to restore credit.");
        } else {
          SL.say("Bank loan accrued +" + SL.money(fee) + " interest (Debt: " + SL.money(S.debt) + ").");
        }
      }
    }
  };

  bank.toggleDirectDeposit = function () {
    SL.state.directDeposit = !SL.state.directDeposit;
    SL.say(SL.state.directDeposit ? "Direct Deposit ON: job pay goes to Checking." : "Direct Deposit OFF: job pay goes to Cash.");
  };

  bank.menuItems = function (kind) {
    var S = SL.state;
    var A = [];
    function add(l, d, ok, run) { A.push({ l: l, d: d, ok: ok, run: run }); }
    function go(k, title) { return function () { SL.ui.openMenu({ k: k, n: title, e: "" }); }; }

    if (kind === "bank_stmt" || kind === "ph_bank_stmt") {
      add("Account balances", "Checking " + SL.money(S.bank) + "  |  Savings " + SL.money(S.savings) + "  |  Debt " + SL.money(S.debt), false, function () {});
      if (!S.bankTx.length) add("No transactions yet", "Deposits, withdrawals, interest & paychecks appear here", false, function () {});
      else S.bankTx.forEach(function (tx) {
        var sign = tx.delta >= 0 ? "+" + SL.money(tx.delta) : "-" + SL.money(-tx.delta);
        add("Day " + tx.day + " " + String(tx.hour).padStart(2, "0") + ":00  " + tx.label, sign, false, function () {});
      });
      add("< Back", kind === "ph_bank_stmt" ? "Phone Bank" : "Teller Window", true, go(kind === "ph_bank_stmt" ? "ph_bank" : "bank_teller", kind === "ph_bank_stmt" ? "Bank" : "First Street Bank"));
      return A;
    }

    if (kind === "ph_bank") {
      var units = 0, worth = 0;
      SL.DR_KEYS.forEach(function (k) { units += S.stash[k]; worth += S.stash[k] * SL.DR[k].p * 1.5; });
      var cars = (SL.world.cars || []).filter(function (c) { return c.owned; }).length;
      Object.keys(SL.world.mapCars || {}).forEach(function (m) {
        cars += (SL.world.mapCars[m] || []).filter(function (c) { return c.owned; }).length;
      });
      add("Cash on hand", SL.money(S.cash) + " (deposit/withdraw at Bank or ATM)", false, function () {});
      add("Checking", SL.money(S.bank) + " (safe from arrest/street loss)", false, function () {});
      add("Savings (2%/day)", SL.money(S.savings), false, function () {});
      add("Loan debt (5%/day)", S.debt > 0 ? SL.money(S.debt) + " (due Day " + S.loanDueDay + ")" : "$0 - clear", false, function () {});
      add("Net worth", SL.money(SL.netWorth()) + "  |  Stash " + units + " (~" + SL.money(worth) + ")  |  Cars " + cars, false, function () {});
      add("Checking -> Savings $100", "Earns 2%/day interest", S.bank >= 100, function () { bank.toSavings(100); });
      add("Checking -> Savings $500", "Earns 2%/day interest", S.bank >= 500, function () { bank.toSavings(500); });
      add("Checking -> Savings All", "Move " + SL.money(S.bank), S.bank >= 1, function () { bank.toSavings(S.bank); });
      add("Savings -> Checking $100", "Move back to checking", S.savings >= 100, function () { bank.fromSavings(100); });
      add("Savings -> Checking $500", "Move back to checking", S.savings >= 500, function () { bank.fromSavings(500); });
      add("Savings -> Checking All", "Move " + SL.money(S.savings), S.savings >= 1, function () { bank.fromSavings(S.savings); });
      if (S.debt > 0) {
        add("Repay loan $100", "From Checking (or Cash)", S.bank + S.cash >= Math.min(100, S.debt), function () { bank.repayLoan(100); });
        add("Repay loan $500", "From Checking (or Cash)", S.bank + S.cash >= Math.min(500, S.debt), function () { bank.repayLoan(500); });
        add("Pay off full loan", SL.money(S.debt), S.bank + S.cash >= S.debt, function () { bank.repayLoan(S.debt); });
      }
      add("Direct Deposit: " + (S.directDeposit ? "ON" : "OFF"), "Route job paychecks straight into Checking", true, bank.toggleDirectDeposit);
      add("View Statement", S.bankTx.length + " recent transactions", true, go("ph_bank_stmt", "Bank Statement"));
      add("< Back", "", true, go("ph", "Phone"));
      return A;
    }

    var atm = kind === "bank_atm";
    add("Account Summary", "Cash " + SL.money(S.cash) + "  |  Checking " + SL.money(S.bank) + "  |  Savings " + SL.money(S.savings), false, function () {});
    if (!atm) {
      var lim = bank.loanLimit();
      var avail = Math.max(0, lim - S.debt);
      add("Loan & Credit", bank.overdue() ? "OVERDUE " + SL.money(S.debt) + " - repay to unlock credit!" : "Debt " + SL.money(S.debt) + "  |  Credit limit " + SL.money(lim) + " (avail " + SL.money(avail) + ")", false, function () {});
    }
    [50, 100, 250, 500, 1000].forEach(function (v) {
      add("Deposit " + SL.money(v), "Cash -> Checking", S.cash >= v, function () { bank.deposit(v); });
    });
    add("Deposit All", "Deposit " + SL.money(Math.floor(S.cash)) + " -> Checking", S.cash >= 1, function () { bank.deposit(S.cash); });
    [50, 100, 250, 500, 1000].forEach(function (v) {
      add("Withdraw " + SL.money(v), "Checking -> Cash", S.bank >= v, function () { bank.withdraw(v); });
    });
    add("Withdraw All", "Withdraw " + SL.money(Math.floor(S.bank)) + " -> Cash", S.bank >= 1, function () { bank.withdraw(S.bank); });
    add("To Savings $50", "Checking -> Savings (2%/day)", S.bank >= 50, function () { bank.toSavings(50); });
    add("To Savings $100", "Checking -> Savings (2%/day)", S.bank >= 100, function () { bank.toSavings(100); });
    add("To Savings $250", "Checking -> Savings (2%/day)", S.bank >= 250, function () { bank.toSavings(250); });
    add("To Savings $500", "Checking -> Savings (2%/day)", S.bank >= 500, function () { bank.toSavings(500); });
    add("To Savings $1,000", "Checking -> Savings (2%/day)", S.bank >= 1000, function () { bank.toSavings(1000); });
    add("To Savings All", "Move " + SL.money(Math.floor(S.bank)) + " to Savings", S.bank >= 1, function () { bank.toSavings(S.bank); });
    add("From Savings $50", "Savings -> Checking", S.savings >= 50, function () { bank.fromSavings(50); });
    add("From Savings $100", "Savings -> Checking", S.savings >= 100, function () { bank.fromSavings(100); });
    add("From Savings $250", "Savings -> Checking", S.savings >= 250, function () { bank.fromSavings(250); });
    add("From Savings $500", "Savings -> Checking", S.savings >= 500, function () { bank.fromSavings(500); });
    add("From Savings $1,000", "Savings -> Checking", S.savings >= 1000, function () { bank.fromSavings(1000); });
    add("From Savings All", "Move " + SL.money(Math.floor(S.savings)) + " to Checking", S.savings >= 1, function () { bank.fromSavings(S.savings); });
    if (!atm) {
      var lim2 = bank.loanLimit();
      var avail2 = Math.max(0, lim2 - S.debt);
      add("Take Loan $500", "5%/day interest -> Checking", !bank.overdue() && avail2 >= 500, function () { bank.takeLoan(500); });
      add("Take Loan $1,000", "5%/day interest -> Checking", !bank.overdue() && avail2 >= 1000, function () { bank.takeLoan(1000); });
      if (S.debt > 0) {
        add("Repay Loan $100", "From Checking (or Cash)", S.bank + S.cash >= Math.min(100, S.debt), function () { bank.repayLoan(100); });
        add("Repay Loan $500", "From Checking (or Cash)", S.bank + S.cash >= Math.min(500, S.debt), function () { bank.repayLoan(500); });
        add("Pay Off Loan", "Clear " + SL.money(S.debt) + " debt", S.bank + S.cash >= S.debt, function () { bank.repayLoan(S.debt); });
      }
      add("Direct Deposit: " + (S.directDeposit ? "ON" : "OFF"), "Route job paychecks straight to Checking", true, bank.toggleDirectDeposit);
      add("Account Statement", "Last " + S.bankTx.length + " transactions", true, go("bank_stmt", "Bank Statement"));
      add("Rob the bank", "Risk ~" + Math.round(SL.crimeRisk(55)) + "% · $6,000–20,000 · needs a gun", S.wpn > 0, function () {
        SL.crime("Bank robbery", 55, 6000, 20000, 50, 2, 10);
      });
    }
    return A;
  };
})(window.SL = window.SL || {});
