<?php

namespace App\Enums;

enum OccurrenceStatus: string
{
    /** A transaction fulfils it. */
    case Paid = 'paid';
    /** Set aside for this time: it does not count. */
    case Skipped = 'skipped';
    /** Its date has passed without a transaction. */
    case Overdue = 'overdue';
    /** Due today. */
    case Due = 'due';
    /** Still to come. */
    case Upcoming = 'upcoming';
}
