<?php

namespace App\Http\Controllers;

use App\Homepage\HomepageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class HomepageController extends Controller
{
    public function __invoke(Request $request, HomepageService $homepage): JsonResponse
    {
        return response()->json(['data' => $homepage->blocks($request)]);
    }
}
